import { useEffect, useRef, useState } from "react";

type OtpAction = "send" | "verify";

export function useOtpRequestGate(phone: string) {
  const inFlight = useRef(false);
  const limits = useRef(new Map<string, number>());
  const [deadlines, setDeadlines] = useState<ReadonlyMap<string, number>>(() => new Map());
  const [now, setNow] = useState(0);
  const [issuedCode, setIssuedCode] = useState<{ phone: string; expiresAt: number }>();

  const secondsLeft = (action: OtpAction) =>
    Math.max(0, Math.ceil(((deadlines.get(`${phone}:${action}`) ?? 0) - now) / 1000));
  const sendWait = secondsLeft("send");
  const verifyWait = secondsLeft("verify");

  useEffect(() => {
    if (!sendWait && !verifyWait) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [sendWait, verifyWait]);

  useEffect(() => {
    if (!issuedCode) return;
    const timer = window.setTimeout(() => setIssuedCode(undefined), Math.max(0, issuedCode.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [issuedCode]);

  function defer(action: OtpAction, seconds: number) {
    const time = Date.now();
    for (const [key, until] of limits.current) {
      if (until <= time) limits.current.delete(key);
    }
    limits.current.set(`${phone}:${action}`, time + seconds * 1000);
    setDeadlines(new Map(limits.current));
    setNow(time);
  }

  return {
    sendWait,
    verifyWait,
    hasCode: issuedCode?.phone === phone,
    resumeCode() {
      return !inFlight.current && issuedCode?.phone === phone && issuedCode.expiresAt > Date.now();
    },
    recordSend(expiresIn: unknown) {
      const ttl = typeof expiresIn === "number" && Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 300;
      setIssuedCode({ phone, expiresAt: Date.now() + ttl * 1000 });
      defer("send", 30);
    },
    discardCode() {
      setIssuedCode((current) => current?.phone === phone ? undefined : current);
    },
    begin(action: OtpAction) {
      if (inFlight.current || (limits.current.get(`${phone}:${action}`) ?? 0) > Date.now()) return false;
      inFlight.current = true;
      return true;
    },
    finish() {
      inFlight.current = false;
    },
    defer,
    applyRateLimit(action: OtpAction, response: Response, secondsFromBody: unknown) {
      if (response.status !== 429) return false;
      const seconds = Number(response.headers.get("Retry-After") ?? secondsFromBody);
      if (!Number.isFinite(seconds) || seconds <= 0) return false;
      defer(action, seconds);
      return true;
    },
  };
}

export function formatOtpWait(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
