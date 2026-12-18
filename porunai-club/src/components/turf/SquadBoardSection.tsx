"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import {
  AlertTriangle,
  Calculator,
  Check,
  Copy,
  MessageCircle,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { INITIAL_OPEN_SPOTS, OpenSpotListing, SportId } from "./turfData";

const EASE = [0.22, 1, 0.36, 1] as const;

const SPORT_PRESETS: Record<
  SportId,
  { label: string; defaultFee: number; defaultPlayers: number; urgentRole: string }
> = {
  football: {
    label: "Football",
    defaultFee: 2400,
    defaultPlayers: 12,
    urgentRole: "Last-Minute Sub · Box-to-Box / GK",
  },
  volleyball: {
    label: "Volleyball",
    defaultFee: 1500,
    defaultPlayers: 12,
    urgentRole: "Last-Minute Sub · Setter / Spiker",
  },
  cricket: {
    label: "Box Cricket",
    defaultFee: 2200,
    defaultPlayers: 12,
    urgentRole: "Last-Minute Sub · All-Rounder",
  },
};

export default function SquadBoardSection({
  syncedFee,
  onNotify,
}: {
  syncedFee?: number | null;
  onNotify?: (msg: string) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.92", "start 0.35"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const boardY = useTransform(smooth, [0, 1], [44, 0]);
  const boardScale = useTransform(smooth, [0, 1], [0.985, 1]);

  const [sportPreset, setSportPreset] = useState<SportId>("football");
  const [totalFeeInput, setTotalFeeInput] = useState<string>(
    syncedFee ? String(syncedFee) : "2400"
  );
  const [playerCountInput, setPlayerCountInput] = useState<string>("12");
  const [paidCount, setPaidCount] = useState<number>(9);
  const [copied, setCopied] = useState<boolean>(false);
  const [reminderCopied, setReminderCopied] = useState<boolean>(false);

  const [spots, setSpots] = useState<OpenSpotListing[]>(INITIAL_OPEN_SPOTS);

  React.useEffect(() => {
    if (syncedFee && syncedFee > 0) {
      setTotalFeeInput(String(syncedFee));
    }
  }, [syncedFee]);

  const handleSelectPreset = (s: SportId) => {
    setSportPreset(s);
    const preset = SPORT_PRESETS[s];
    setTotalFeeInput(String(preset.defaultFee));
    setPlayerCountInput(String(preset.defaultPlayers));
    setPaidCount(Math.max(1, preset.defaultPlayers - 3));
  };

  const numericFee = Math.max(0, Number(totalFeeInput) || 0);
  const numericPlayers = Math.max(
    1,
    Math.min(30, Math.floor(Number(playerCountInput) || 1))
  );
  const clampedPaid = Math.min(numericPlayers, Math.max(0, paidCount));
  const pendingPlayers = Math.max(0, numericPlayers - clampedPaid);

  const perPlayerShare = useMemo(
    () => Math.ceil(numericFee / numericPlayers),
    [numericFee, numericPlayers]
  );

  const handlePostUrgentSub = () => {
    const preset = SPORT_PRESETS[sportPreset];
    const urgentSpot: OpenSpotListing = {
      id: `urgent-${Date.now()}`,
      matchTitle: `Last-Minute Sub · ${preset.label}`,
      sport: sportPreset,
      hostName: "Squad Captain",
      timeSlot: "Tonight · Kick-off in 45 mins",
      perHeadFee: perPlayerShare,
      neededRole: preset.urgentRole,
      skillLevel: "All-Rounder",
      openSpots: 1,
      note: "Urgent bailer replacement needed! Direct ₹0 convenience fee split.",
    };
    setSpots((prev) => [urgentSpot, ...prev]);
    onNotify?.(`Posted Urgent Sub for ${preset.label} (₹${perPlayerShare}/head).`);
    document
      .getElementById("find-teammate")
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handleCopySplitLink = async () => {
    const shareUrl = `https://porunaiclub.in/turf/split?amount=${numericFee}&players=${numericPlayers}&each=${perPlayerShare}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    onNotify?.(
      `Split link copied: ₹${perPlayerShare.toLocaleString("en-IN")} each.`
    );
    setTimeout(() => setCopied(false), 2400);
  };

  const handleSendPendingReminder = async () => {
    const msg = `Porunai Turf Reminder (${SPORT_PRESETS[sportPreset].label}): ${pendingPlayers} pending share(s) of ₹${perPlayerShare.toLocaleString("en-IN")} each. Total ₹${numericFee.toLocaleString("en-IN")} ÷ ${numericPlayers}. Please settle via UPI!`;
    try {
      await navigator.clipboard.writeText(msg);
    } catch {
      // ignore
    }
    setReminderCopied(true);
    onNotify?.(
      `Copied WhatsApp reminder for ${pendingPlayers} pending friend(s) (₹${perPlayerShare} each).`
    );
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
    setTimeout(() => setReminderCopied(false), 2400);
  };

  const handleRsvpJoin = (id: string) => {
    setSpots((prev) =>
      prev.map((item) => {
        if (item.id !== id || item.joinedByUser || item.openSpots <= 0) {
          return item;
        }
        onNotify?.(`RSVP confirmed for "${item.matchTitle}".`);
        return {
          ...item,
          openSpots: item.openSpots - 1,
          joinedByUser: true,
        };
      })
    );
  };

  return (
    <section
      ref={sectionRef}
      id="split-fee"
      className="relative overflow-hidden bg-gradient-to-b from-[#0b1b14] via-[#122B21] to-[#081116] text-[#F4F6F5] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#F5C724]/20"
    >
      {/* Rising Board Container */}
      <motion.div
        style={{ y: boardY, scale: boardScale }}
        initial={{ opacity: 0.92 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="mx-auto max-w-7xl rounded-[32px] border border-[#F5C724]/30 bg-[#081116]/75 backdrop-blur-2xl p-6 sm:p-10 shadow-[0_28px_70px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.18)] space-y-10"
      >
        {/* Top Dual Headings + Sport Preset Pills */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 border-b border-[#F5C724]/20 pb-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C724]/40 bg-[#17362A] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5C724]">
                <Calculator className="h-3.5 w-3.5" />
                Smart Split-Bill Engine
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                <Users className="h-3.5 w-3.5" />
                Find a Teammate
              </span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F4F6F5]">
              Split Shares &amp; Fill Your Squad{" "}
              <span className="text-[#F5C724]">Zero Drama</span>
            </h2>
          </div>

          <div className="inline-flex rounded-full border border-[#F5C724]/25 bg-[#0f241b]/80 p-1 self-start">
            {(["football", "volleyball", "cricket"] as const).map((s) => {
              const active = s === sportPreset;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSelectPreset(s)}
                  className={`rounded-full px-4 py-1.5 text-xs font-extrabold tracking-wider transition cursor-pointer ${
                    active
                      ? "bg-[#F5C724] text-[#081116]"
                      : "text-[#B5C7BF] hover:text-white"
                  }`}
                >
                  {SPORT_PRESETS[s].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Two-Card Squad Callout Strip: Last-Minute Bailer & Non-Payer Friend */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1: The Last-Minute Bailer */}
          <div className="rounded-3xl border border-[#F5C724]/30 bg-gradient-to-br from-[#17362A]/85 to-[#0b1b14]/90 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F5C724]">
                  <AlertTriangle className="h-4 w-4" />
                  The Last-Minute Bailer
                </span>
                <span className="rounded-full bg-[#F5C724]/15 border border-[#F5C724]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#F5C724]">
                  {SPORT_PRESETS[sportPreset].label}
                </span>
              </div>
              <p className="text-xs text-[#B5C7BF] leading-relaxed">
                Teammate dropped out 45 mins before kick-off? Post an instant{" "}
                <strong className="text-[#F4F6F5]">Last-Minute Sub</strong>{" "}
                spot at ₹{perPlayerShare.toLocaleString("en-IN")}/head so your
                squad never plays short.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePostUrgentSub}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#081116] transition cursor-pointer self-start"
            >
              <UserPlus className="h-4 w-4" />
              <span>Post Urgent Sub</span>
            </button>
          </div>

          {/* Card 2: The Non-Payer */}
          <div className="rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#122B21]/90 to-[#081116]/95 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                  <Wallet className="h-4 w-4" />
                  The Non-Payer (&ldquo;I&apos;ll Pay After&rdquo;)
                </span>
                <span className="rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                  {clampedPaid} Paid · {pendingPlayers} Pending
                </span>
              </div>
              <p className="text-xs text-[#B5C7BF] leading-relaxed">
                Track who settled and send a crisp WhatsApp nudge with their
                exact{" "}
                <strong className="text-[#F4F6F5]">
                  ₹{perPlayerShare.toLocaleString("en-IN")}
                </strong>{" "}
                share.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#081116] px-3 py-1 text-xs">
                <span className="text-[#B5C7BF]">Paid:</span>
                <button
                  type="button"
                  onClick={() => setPaidCount((c) => Math.max(0, c - 1))}
                  className="font-bold text-[#F5C724] px-1 cursor-pointer"
                >
                  -
                </button>
                <span className="font-extrabold">{clampedPaid}</span>
                <button
                  type="button"
                  onClick={() =>
                    setPaidCount((c) => Math.min(numericPlayers, c + 1))
                  }
                  className="font-bold text-[#F5C724] px-1 cursor-pointer"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={handleSendPendingReminder}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2 text-xs font-bold text-emerald-300 transition cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>
                  {reminderCopied ? "Reminder Copied" : "Pending Share Reminder"}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Split: Smart Split-Bill Calculator (Left) + Find a Teammate Board (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Split-Bill Card */}
          <div className="lg:col-span-5 rounded-3xl border border-[#F5C724]/25 bg-[#0f241b]/75 p-6 space-y-5">
            <h3 className="text-base font-bold text-[#F4F6F5]">
              Smart Split-Bill Engine
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#B5C7BF] mb-1">
                  Court Fee (₹)
                </label>
                <input
                  type="number"
                  value={totalFeeInput}
                  onChange={(e) => setTotalFeeInput(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#081116] px-3 py-2 text-sm font-bold text-[#F4F6F5] focus:border-[#F5C724] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#B5C7BF] mb-1">
                  Squad Size
                </label>
                <input
                  type="number"
                  value={playerCountInput}
                  onChange={(e) => setPlayerCountInput(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#081116] px-3 py-2 text-sm font-bold text-[#F4F6F5] focus:border-[#F5C724] focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#F5C724]/30 bg-[#081116]/80 p-4 flex items-baseline justify-between">
              <div>
                <div className="text-[11px] text-[#B5C7BF]">
                  Per-Player Share
                </div>
                <div className="text-[10px] text-emerald-300">
                  ₹0.00 Convenience Fee
                </div>
              </div>
              <div className="text-3xl font-black text-[#F5C724]">
                ₹{perPlayerShare.toLocaleString("en-IN")}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopySplitLink}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] py-3 text-xs font-extrabold uppercase tracking-wider text-[#081116] transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Split Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Squad Split Link</span>
                </>
              )}
            </button>
          </div>

          {/* Find a Teammate Open Spots */}
          <div id="find-teammate" className="lg:col-span-7 space-y-3">
            <h3 className="text-base font-bold text-[#F4F6F5]">
              Find a Teammate · Open Squad Spots
            </h3>
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {spots.map((spot) => (
                <div
                  key={spot.id}
                  className="rounded-2xl border border-white/15 bg-[#0f241b]/75 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#F4F6F5]">
                        {spot.matchTitle}
                      </span>
                      {spot.id.startsWith("urgent-") && (
                        <span className="rounded-full bg-[#F5C724] px-2 py-0.5 text-[10px] font-extrabold text-[#081116]">
                          URGENT SUB
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#B5C7BF] mt-0.5">
                      {spot.timeSlot} • {spot.neededRole}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-[#F5C724]">
                      ₹{spot.perHeadFee}/head
                    </span>
                    <button
                      type="button"
                      disabled={spot.joinedByUser || spot.openSpots <= 0}
                      onClick={() => handleRsvpJoin(spot.id)}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                        spot.joinedByUser
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/35"
                          : "bg-[#F5C724] hover:bg-[#ffd644] text-[#081116]"
                      }`}
                    >
                      {spot.joinedByUser
                        ? "RSVP'd"
                        : `Join (${spot.openSpots} left)`}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
