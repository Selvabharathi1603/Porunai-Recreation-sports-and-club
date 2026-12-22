"use client";

import React, { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock, Maximize2, QrCode, Radio, RefreshCw, Waves } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { TvSlotStatus, TvStatusPayload } from "@/types/tv";

function slotPillClasses(status: TvSlotStatus): string {
  if (status === "AVAILABLE") {
    return "border-emerald-400/50 bg-emerald-500/20 text-emerald-100";
  }
  if (status === "ONGOING" || status === "HELD") {
    return "border-[#F5C724]/75 bg-[#F5C724]/20 text-[#FFE580]";
  }
  return "border-rose-400/55 bg-rose-500/20 text-rose-100";
}

function slotBadgeClasses(status: TvSlotStatus): string {
  if (status === "AVAILABLE") {
    return "bg-emerald-500/30 text-emerald-100 border border-emerald-300/30";
  }
  if (status === "ONGOING" || status === "HELD") {
    return "bg-[#F5C724] text-[#122B21]";
  }
  return "bg-rose-500/35 text-rose-100 border border-rose-300/30";
}

function slotBadgeLabel(status: TvSlotStatus): string {
  if (status === "AVAILABLE") return "AVAILABLE";
  if (status === "ONGOING") return "ONGOING";
  if (status === "HELD") return "HELD";
  if (status === "CLOSED") return "CLOSED";
  return "BOOKED";
}

function formatRemaining(mins: number | null): string {
  if (mins === null || mins <= 0) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m left`;
  if (h > 0) return `${h}h left`;
  return `${m} min left`;
}

export default function ClubTvBoard() {
  const prefersReducedMotion = useReducedMotion();
  const [data, setData] = useState<TvStatusPayload | null>(null);
  const [reconnecting, setReconnecting] = useState(false);
  const [clockLabel, setClockLabel] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/tv`, { cache: "no-store" });
      if (!res.ok) throw new Error("TV feed unavailable");
      const json = (await res.json()) as TvStatusPayload;
      setData(json);
      setReconnecting(false);
    } catch {
      setReconnecting(true);
    }
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const timePart = now.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
      });
      const datePart = now.toLocaleDateString("en-IN", {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: "Asia/Kolkata",
      });
      setClockLabel(`${timePart.toUpperCase()} · ${datePart.toUpperCase()}`);
    };
    updateClock();
    const clockId = window.setInterval(updateClock, 15_000);
    return () => window.clearInterval(clockId);
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void fetchStatus();
    });
    const pollId = window.setInterval(() => {
      void fetchStatus();
    }, 20_000);
    return () => {
      active = false;
      window.clearInterval(pollId);
    };
  }, [fetchStatus]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen browser blocks
    }
  };

  const cfg = data?.config;
  const coworkingLive = cfg?.services?.coworking?.mode === "LIVE" && Boolean(data?.coworking);
  const banquetLive = cfg?.services?.banquet?.mode === "LIVE" && Boolean(data?.banquet);
  const cafeLive = cfg?.services?.cafe?.mode === "LIVE" && Boolean(data?.cafe);

  const cardMotion = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
        };

  return (
    <div className="min-h-screen w-full bg-[#091510] text-[#F7F4EB] flex flex-col justify-between p-4 lg:p-6 gap-4 overflow-x-hidden">
      {/* Top Broadcast Header */}
      <motion.header
        {...cardMotion(0)}
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F5C724]/25 bg-[#122B21] px-6 py-3.5 shadow-xl"
      >
        <div className="flex items-center gap-4">
          <img
            src="/images/porunai-logo-en.png"
            alt="Porunai Sports & Recreation Club"
            className="h-11 w-auto object-contain"
          />
          <div className="h-8 w-px bg-white/15 hidden sm:block" />
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {cfg?.boardTitle || "Porunai Sports & Recreation Club · Tirunelveli"}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {/* Legend */}
          <div className="hidden xl:flex items-center gap-3 rounded-full border border-white/10 bg-[#091510]/60 px-3.5 py-1.5 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 text-emerald-200">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Available
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#FFE580]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F5C724]" /> Ongoing
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-200">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Booked
            </span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#091510]/80 px-4 py-1.5 text-xs sm:text-sm font-bold tracking-wide text-[#F7F4EB] tabular-nums">
            <Clock className="h-4 w-4 text-[#F5C724]" />
            <span>{clockLabel || "LIVE IST"}</span>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider ${
              reconnecting
                ? "border border-amber-400/50 bg-amber-500/20 text-amber-200"
                : "border border-emerald-400/45 bg-emerald-500/20 text-emerald-200"
            }`}
          >
            {reconnecting ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Reconnecting</span>
              </>
            ) : (
              <>
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                <span>Live</span>
              </>
            )}
          </div>

          {!isFullscreen && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title="Toggle Fullscreen (F11)"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#F5C724]/40 bg-[#F5C724]/15 hover:bg-[#F5C724] text-[#F5C724] hover:text-[#122B21] px-3.5 py-1.5 text-xs font-bold transition cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fullscreen</span>
            </button>
          )}
        </div>
      </motion.header>

      {/* Main Row */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Turf Arena Live Slots */}
        <motion.section
          {...cardMotion(0.06)}
          className={`${
            coworkingLive ? "lg:col-span-4" : "lg:col-span-5"
          } rounded-3xl border border-[#F5C724]/20 bg-[#122B21] p-5 flex flex-col justify-between shadow-xl`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                {data?.turf.arenaName || "Porunai Turf"}
              </h2>
              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-right">
                <div className="text-lg font-black text-emerald-200 tabular-nums leading-none">
                  {data ? `${data.turf.availableCount}/${data.turf.totalCount}` : "--"}
                </div>
                <div className="text-[10px] font-bold text-emerald-200/85">Open Today</div>
              </div>
            </div>

            {/* Active Ongoing Turf Slot Banner with Remaining Time */}
            <AnimatePresence mode="wait">
              {data?.turf.currentSlot && (
                <motion.div
                  key={data.turf.currentSlot.startTime}
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="rounded-2xl border border-[#F5C724]/65 bg-[#F5C724]/15 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-[#F5C724]">Current Slot</div>
                    <div className="text-base font-extrabold text-white tabular-nums">
                      {data.turf.currentSlot.label}
                    </div>
                  </div>
                  {data.turf.currentSlot.remainingMins !== null && (
                    <span className="rounded-full bg-[#F5C724] px-3.5 py-1 text-xs font-black text-[#122B21] tabular-nums">
                      {formatRemaining(data.turf.currentSlot.remainingMins)}
                    </span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {data?.turf.closed ? (
              <div className="rounded-2xl border border-rose-400/35 bg-rose-500/15 p-5 text-center space-y-1">
                <div className="text-base font-extrabold text-rose-200">Turf Closed Today</div>
                <div className="text-xs text-rose-100/80">
                  {data.turf.closureReason || "Scheduled maintenance"}
                </div>
              </div>
            ) : !data || data.turf.slots.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#0d2018] p-6 text-center text-sm text-white/70">
                All today&apos;s turf slots have concluded. Scan QR to book tomorrow.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {data.turf.slots.map((slot) => (
                  <motion.div
                    layout={!prefersReducedMotion}
                    key={slot.startTime}
                    className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors duration-300 ${slotPillClasses(
                      slot.status
                    )}`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold tabular-nums">{slot.label}</div>
                      {slot.isOngoing && slot.remainingMins !== null && (
                        <div className="text-[11px] font-bold text-[#FFE580] tabular-nums">
                          {formatRemaining(slot.remainingMins)}
                        </div>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wider shrink-0 ${slotBadgeClasses(
                        slot.status
                      )}`}
                    >
                      {slotBadgeLabel(slot.status)}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 mt-3 border-t border-white/10 text-xs text-[#B5C7BF]">
            {cfg?.turfNote || "Football · Cricket · Volleyball · Non-marking shoes only"}
          </div>
        </motion.section>

        {/* Swimming Pool Live Sessions */}
        <motion.section
          {...cardMotion(0.12)}
          className={`${
            coworkingLive ? "lg:col-span-3" : "lg:col-span-4"
          } rounded-3xl border border-[#F5C724]/20 bg-[#122B21] p-5 flex flex-col justify-between shadow-xl`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <Waves className="h-5 w-5 text-[#F5C724]" />
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                  Swimming Pool
                </h2>
              </div>
              <div className="rounded-2xl border border-[#F5C724]/40 bg-[#F5C724]/15 px-3.5 py-1.5 text-right">
                <div className="text-lg font-black text-[#F5C724] tabular-nums leading-none">
                  {data ? `${data.pool.openSpotsNow}/${data.pool.totalCapacity}` : "--"}
                </div>
                <div className="text-[10px] font-bold text-[#F5C724]/90">Spots Now</div>
              </div>
            </div>

            {/* Active Ongoing Pool Session with Remaining Time */}
            <div className="rounded-2xl border border-white/15 bg-[#0d2018] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#B5C7BF]">
                  {data?.pool.currentSession?.isOngoing ? "Current Session" : "Next Session"}
                </div>
                <div className="text-sm font-extrabold text-white mt-0.5 tabular-nums">
                  {data?.pool.currentSessionLabel || "Loading schedule..."}
                </div>
              </div>
              {data?.pool.currentSession?.isOngoing &&
                data.pool.currentSession.remainingMins !== null && (
                  <span className="rounded-full bg-[#F5C724] px-3 py-1 text-xs font-black text-[#122B21] tabular-nums">
                    {formatRemaining(data.pool.currentSession.remainingMins)}
                  </span>
                )}
            </div>

            <div className="space-y-2">
              {(data?.pool.sessions || []).map((ses) => (
                <motion.div
                  layout={!prefersReducedMotion}
                  key={ses.startTime}
                  className={`rounded-xl border px-3.5 py-2 flex items-center justify-between gap-2 transition-colors duration-300 ${slotPillClasses(
                    ses.status
                  )}`}
                >
                  <div>
                    <div className="text-xs font-bold tabular-nums">{ses.label}</div>
                    {ses.isOngoing && ses.remainingMins !== null && (
                      <div className="text-[10px] font-bold text-[#FFE580] tabular-nums">
                        {formatRemaining(ses.remainingMins)}
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] font-black tabular-nums">
                    {ses.status === "CLOSED"
                      ? "CLOSED"
                      : ses.status === "ONGOING"
                        ? `ONGOING · ${ses.openSpots}/${ses.totalCapacity}`
                        : `${ses.openSpots}/${ses.totalCapacity} OPEN`}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-white/10 text-xs text-[#B5C7BF]">
            {cfg?.poolNote || "Shower & proper swimwear compulsory"}
          </div>
        </motion.section>

        {/* Phase 2 Optional Coworking Live Panel */}
        {coworkingLive && data?.coworking && (
          <motion.section
            {...cardMotion(0.16)}
            className="lg:col-span-3 rounded-3xl border border-[#F5C724]/20 bg-[#122B21] p-5 flex flex-col justify-between shadow-xl"
          >
            <div className="space-y-4">
              <div className="border-b border-white/10 pb-3">
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                  Coworking Space
                </h2>
              </div>
              <div className="space-y-2">
                {data.coworking.spaces.map((sp) => (
                  <div
                    key={sp.name}
                    className={`rounded-xl border px-3.5 py-2 flex items-center justify-between gap-2 ${slotPillClasses(
                      sp.status
                    )}`}
                  >
                    <span className="text-xs font-bold truncate">{sp.name}</span>
                    <span className="text-[11px] font-black tabular-nums shrink-0">
                      {sp.openCount}/{sp.totalCapacity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-white/10 text-xs text-[#B5C7BF]">
              High-speed fiber · 4K meeting pods
            </div>
          </motion.section>
        )}

        {/* Scan to Book Online QR Card */}
        <motion.aside
          {...cardMotion(0.18)}
          className={`${
            coworkingLive ? "lg:col-span-2" : "lg:col-span-3"
          } rounded-3xl border border-[#F5C724]/45 bg-gradient-to-b from-[#163629] to-[#0f241c] p-5 flex flex-col items-center justify-center text-center gap-4 shadow-xl`}
        >
          <div className="inline-flex items-center gap-2 text-lg font-editorial font-semibold text-[#F5C724]">
            <QrCode className="h-5 w-5" />
            <span>{cfg?.bookingQrLabel || "Scan to Book Online"}</span>
          </div>

          <motion.div
            whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
            transition={{ duration: 0.25 }}
            className="rounded-2xl bg-white p-4 shadow-2xl"
          >
            <QRCodeSVG
              value={cfg?.bookingQrUrl || "https://example.com/porunai-booking-placeholder"}
              size={180}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#122B21"
            />
          </motion.div>

          <div className="space-y-1">
            <div className="text-sm font-extrabold text-white">
              {cfg?.bookingQrSubtext || "Book Turf & Pool Slots Instantly"}
            </div>
            <div className="text-[11px] text-[#B5C7BF] break-all max-w-[230px]">
              {cfg?.bookingQrUrl || "https://example.com/porunai-booking-placeholder"}
            </div>
          </div>
        </motion.aside>
      </main>

      {/* Bottom Strip: Phase 1 Coming Soon OR Phase 2 Live Banquet & Cafe */}
      <motion.footer
        {...cardMotion(0.24)}
        className={`grid grid-cols-1 ${
          coworkingLive ? "md:grid-cols-2" : "md:grid-cols-3"
        } gap-4`}
      >
        {!coworkingLive && (
          <div className="rounded-2xl border border-[#F5C724]/20 bg-[#10221A] px-5 py-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-editorial text-xl font-semibold text-white">
                Coworking Space
              </span>
              <span className="rounded-full border border-[#F5C724]/40 bg-[#F5C724]/15 px-3 py-0.5 text-[11px] font-bold text-[#F5C724]">
                {cfg?.services?.coworking?.label || "Coming Soon"}
              </span>
            </div>
            <p className="text-xs text-[#B5C7BF]">
              {cfg?.services?.coworking?.note ||
                "Premium desks, meeting rooms & high-speed Wi-Fi"}
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-[#F5C724]/20 bg-[#10221A] px-5 py-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-editorial text-xl font-semibold text-white">
              Grand Banquet Hall
            </span>
            <span
              className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                banquetLive
                  ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  : "border border-[#F5C724]/40 bg-[#F5C724]/15 text-[#F5C724]"
              }`}
            >
              {banquetLive
                ? "Live Bookings Open"
                : cfg?.services?.banquet?.label || "Coming Soon"}
            </span>
          </div>
          <p className="text-xs text-[#B5C7BF]">
            {banquetLive && data?.banquet
              ? data.banquet.headline
              : cfg?.services?.banquet?.note || "Grand events, private dining & acoustic hall"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#F5C724]/20 bg-[#10221A] px-5 py-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-editorial text-xl font-semibold text-white">
              Cafe &amp; Lounge
            </span>
            <span
              className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                cafeLive
                  ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  : "border border-[#F5C724]/40 bg-[#F5C724]/15 text-[#F5C724]"
              }`}
            >
              {cafeLive && data?.cafe
                ? data.cafe.statusLabel
                : cfg?.services?.cafe?.label || "Coming Soon"}
            </span>
          </div>
          <p className="text-xs text-[#B5C7BF]">
            {cafeLive && data?.cafe
              ? `${data.cafe.hoursLabel} · ${data.cafe.specialNote}`
              : cfg?.services?.cafe?.note || "Fresh menu, club lounge & viewing deck"}
          </p>
        </div>
      </motion.footer>
    </div>
  );
}
