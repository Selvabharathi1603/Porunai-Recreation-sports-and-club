"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Loader2,
  RefreshCw,
} from "lucide-react";

import CustomerLoginTicket from "./CustomerLoginTicket";
import ticketStyles from "./CustomerLoginTicket.module.css";
import otpStyles from "./OtpCode.module.css";
import { formatOtpWait, useOtpRequestGate } from "./useOtpRequestGate";

const API_BASE = API_BASE_URL;

export interface VerifiedUser {
  id: string;
  full_name: string;
  whatsapp_phone: string;
  is_verified: boolean;
}

export default function WhatsAppOtpAuth({
  onVerified,
  ctaLabel = "Continue",
}: {
  onVerified?: (user: VerifiedUser, token: string) => void;
  ctaLabel?: string;
}) {
  const [step, setStep] = useState<"entry" | "otp" | "verified">("entry");
  const [fullName, setFullName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [retryVerification, setRetryVerification] = useState(false);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [verifiedData, setVerifiedData] = useState<{ user: VerifiedUser; token: string } | null>(
    null
  );

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const rawDigits = phone.replace(/\D/g, "");
  const cleanDigits =
    rawDigits.length === 12 && rawDigits.startsWith("91")
      ? rawDigits.slice(2)
      : rawDigits.length === 11 && rawDigits.startsWith("0")
      ? rawDigits.slice(1)
      : rawDigits;
  const isNameValid = fullName.trim().length >= 2;
  const isPhoneValid = /^[6-9]\d{9}$/.test(cleanDigits);
  const fullPhone = `+91${cleanDigits}`;
  const gate = useOtpRequestGate(fullPhone);

  const maskedPhone =
    cleanDigits.length >= 5
      ? `${countryCode} ${cleanDigits.slice(0, 2)}••• ••${cleanDigits.slice(-3)}`
      : fullPhone;

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isNameValid || !isPhoneValid || sending) return;
    if (step === "entry" && gate.resumeCode()) {
      setErrorMsg(null);
      setStep("otp");
      return;
    }
    if (!gate.begin("send")) return;
    setErrorMsg(null);
    setSending(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/whatsapp/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          whatsapp_phone: fullPhone,
        }),
      });
      const data = await res.json().catch(() => null);
      if (gate.applyRateLimit("send", res, data?.retry_after_seconds ?? 30)) return;
      if (!res.ok) {
        setErrorMsg(data?.error || "Unable to send WhatsApp OTP.");
        return;
      }
      setDevOtpHint(typeof data.dev_otp === "string" ? data.dev_otp : null);
      setStep("otp");
      gate.recordSend(data.expires_in_seconds);
      setRetryVerification(false);
      setDigits(["", "", "", "", "", ""]);
      window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch {
      setErrorMsg("Could not send a code. Check your connection and try again.");
    } finally {
      setSending(false);
      gate.finish();
    }
  };

  const verifyOtpCode = async (code: string) => {
    if (code.length !== 6 || !gate.begin("verify")) return;
    setErrorMsg(null);
    setChecking(true);
    setRetryVerification(false);
    try {
      const res = await fetch(`${API_BASE}/api/auth/whatsapp/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          whatsapp_phone: fullPhone,
          full_name: fullName.trim(),
          otp: code,
        }),
      });
      const data = await res.json().catch(() => null);
      if (gate.applyRateLimit("verify", res, data?.retry_after_seconds ?? (data ? undefined : 30))) {
        setRetryVerification(true);
        return;
      }
      if (!res.ok) {
        if (res.status === 400 || res.status === 429 || data?.attempts_remaining === 0) gate.discardCode();
        setShakeKey((k) => k + 1);
        const rem =
          typeof data?.attempts_remaining === "number"
            ? ` (${data.attempts_remaining} attempts remaining)`
            : "";
        setErrorMsg((data?.error || "Invalid OTP code.") + rem);
        return;
      }
      setVerifiedData({ user: data.user, token: data.token });
      gate.discardCode();
      setStep("verified");
    } catch {
      setRetryVerification(true);
      setErrorMsg("Verification failed. Please check your backend connection.");
    } finally {
      setChecking(false);
      gate.finish();
    }
  };

  const handleDigitChange = (idx: number, val: string) => {
    const num = val.replace(/\D/g, "");
    if (!num) {
      const next = [...digits];
      next[idx] = "";
      setDigits(next);
      return;
    }
    if (num.length >= 6) {
      const extracted = num.slice(0, 6).split("");
      setDigits(extracted);
      void verifyOtpCode(extracted.join(""));
      return;
    }
    const next = [...digits];
    next[idx] = num.slice(-1);
    setDigits(next);
    if (idx < 5) inputRefs.current[idx + 1]?.focus();
    const joined = next.join("");
    if (joined.length === 6) void verifyOtpCode(joined);
  };

  const handleDigitKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handlePasteText = (text: string) => {
    const match = text.match(/\d{6}/);
    const extracted = match ? match[0] : text.replace(/\D/g, "").slice(0, 6);
    if (extracted.length === 6) {
      const arr = extracted.split("");
      setDigits(arr);
      void verifyOtpCode(extracted);
    } else {
      setErrorMsg("No 6-digit OTP found in pasted text.");
    }
  };

  const handleClipboardPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      handlePasteText(text);
    } catch {
      setErrorMsg("Clipboard permission denied — paste directly into the first box.");
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <CustomerLoginTicket stage={step === "entry" ? "details" : step === "otp" ? "code" : "complete"}>
      <AnimatePresence mode="wait">
        {step === "entry" && (
          <motion.form
            key="entry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onSubmit={handleSendOtp}
            className="space-y-4 sm:space-y-5"
          >
            <div className="space-y-1.5">
              <h2 className={ticketStyles.heading}>Sign in with WhatsApp</h2>
              <p className="text-xs text-[#BBCBC5]">
                We&apos;ll send a six-digit code to your WhatsApp number.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="wa-full-name" className="block text-xs font-semibold text-[#BBCBC5] mb-1.5">
                  Full Name
                </label>
                <input
                  id="wa-full-name"
                  name="wa_full_name"
                  type="text"
                  readOnly={sending}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className={ticketStyles.field + " w-full min-h-[48px] px-3"}
                />
              </div>

              <div>
                <label htmlFor="wa-phone" className="block text-xs font-semibold text-[#BBCBC5] mb-1.5">
                  WhatsApp Phone Number
                </label>
                <div className={ticketStyles.field + " flex min-h-[48px]"}>
                  <select
                    id="wa-country-code"
                    name="wa_country_code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country code"
                    className={ticketStyles.prefix + " bg-transparent"}
                  >
                    <option value="+91">+91</option>
                  </select>
                  <input
                    id="wa-phone"
                    name="wa_phone"
                    type="tel"
                    inputMode="numeric"
                    readOnly={sending}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98765 43210"
                    autoComplete="tel-national"
                    className="min-w-0 flex-1 bg-transparent px-3 font-semibold tabular-nums focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-semibold text-amber-300">
                {errorMsg}
              </p>
            )}

            {gate.sendWait > 0 && !gate.hasCode && (
              <p role="status" className="text-sm text-[#ffe287]">
                OTP requests are temporarily limited. You can request a code when the timer ends.
              </p>
            )}

            <button
              type="submit"
              className={ticketStyles.action}
              disabled={!isNameValid || !isPhoneValid || sending || (gate.sendWait > 0 && !gate.hasCode)}
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending OTP via WhatsApp...</span>
                </>
              ) : (
                <>
                  <span>{gate.hasCode ? "Enter existing code" : gate.sendWait > 0 ? `Try again in ${formatOtpWait(gate.sendWait)}` : "Send WhatsApp OTP"}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </motion.form>
        )}

        {step === "otp" && (
          <motion.div
            key="otp"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="space-y-5"
          >
            <div className="space-y-1.5">
              <h2 className={ticketStyles.heading}>Enter your code</h2>
              <p className="text-xs text-[#BBCBC5]">
                Sent to <span className="font-mono text-white font-semibold">{maskedPhone}</span>
              </p>
              {devOtpHint && (
                <p className="rounded-lg border border-[#F5C724]/35 bg-[#F5C724]/10 px-3 py-1.5 font-mono text-xs text-[#F5C724]">
                  Dev Test OTP: <strong>{devOtpHint}</strong>
                </p>
              )}
            </div>

            <div
              key={shakeKey}
              className={otpStyles.cluster}
              aria-busy={checking}
              onPaste={(e) => {
                e.preventDefault();
                handlePasteText(e.clipboardData.getData("text"));
              }}
            >
              {digits.map((digit, idx) => (
                <div key={idx} className={otpStyles.box}>
                  <input
                    ref={(el) => { inputRefs.current[idx] = el; }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? "one-time-code" : "off"}
                    autoFocus={idx === 0}
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    aria-label={"OTP digit " + (idx + 1)}
                    aria-invalid={Boolean(errorMsg)}
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={handleClipboardPaste}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-white hover:border-[#F5C724]/50 cursor-pointer"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-[#F5C724]" />
                <span>Paste code</span>
              </button>

              {gate.sendWait > 0 ? (
                <span className="font-mono text-[#BBCBC5] tabular-nums">
                  Resend in {formatOtpWait(gate.sendWait)}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSendOtp()}
                  disabled={sending}
                  className="inline-flex items-center gap-1 font-bold text-[#F5C724] hover:underline cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Resend OTP</span>
                </button>
              )}
            </div>

            {gate.verifyWait > 0 && (
              <p role="status" className="text-sm text-[#ffe287]">
                Try verifying again in {formatOtpWait(gate.verifyWait)}.
              </p>
            )}
            {retryVerification && !checking && gate.verifyWait === 0 && digits.every(Boolean) && (
              <button type="button" className={ticketStyles.action} onClick={() => void verifyOtpCode(digits.join(""))}>
                Verify code again
              </button>
            )}
            {checking && (
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#F5C724]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Checking...</span>
              </div>
            )}

            {errorMsg && (
              <p role="alert" className="text-center text-xs font-semibold text-amber-300">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={() => setStep("entry")}
              className="w-full text-center text-xs text-[#BBCBC5] hover:text-white cursor-pointer"
            >
              Change WhatsApp number
            </button>
          </motion.div>
        )}

        {step === "verified" && verifiedData && (
          <motion.div
            key="verified"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.14 }}
            className="space-y-5 text-center"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white">You&apos;re signed in</h2>
              <p className="text-xs text-[#BBCBC5]">
                Signed in as <span className="font-semibold text-white">{verifiedData.user.full_name}</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onVerified?.(verifiedData.user, verifiedData.token)}
              className={ticketStyles.action}
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </CustomerLoginTicket>
    </MotionConfig>
  );
}
