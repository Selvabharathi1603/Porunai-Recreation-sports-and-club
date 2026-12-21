"use client";

import React, { useEffect, useRef, useState } from "react";
import { getGsap } from "@/lib/gsap";
import {
  CafeClosedDate,
  CafeMotionPreset,
  CafeOperatingHour,
  CafeVisitUsCms,
} from "@/types/cafeCms";

interface CafeVisitUsSectionProps {
  data: CafeVisitUsCms;
  hours: CafeOperatingHour[];
  closedDates: CafeClosedDate[];
  motionPreset: CafeMotionPreset;
}

function getVenueOpenState(
  timezone: string,
  hours: CafeOperatingHour[],
  closedDates: CafeClosedDate[]
): { known: boolean; isOpen: boolean; reason?: string } {
  if (!hours || hours.length < 7) return { known: false, isOpen: false };
  try {
    const now = new Date();
    const tz = timezone || "Asia/Kolkata";
    const dateFormatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const todayIso = dateFormatter.format(now);
    const holiday = closedDates.find((c) => c.closed_date.slice(0, 10) === todayIso);
    if (holiday) {
      return { known: true, isOpen: false, reason: holiday.reason_en || "Holiday Closure" };
    }

    const timeParts = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const wk = timeParts.find((p) => p.type === "weekday")?.value || "Mon";
    const hh = Number(timeParts.find((p) => p.type === "hour")?.value || 0);
    const mm = Number(timeParts.find((p) => p.type === "minute")?.value || 0);
    const curMins = hh * 60 + mm;

    const wkMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const dow = wkMap[wk] ?? now.getDay();
    const todayHours = hours.find((h) => h.day_of_week === dow);
    if (!todayHours || todayHours.is_closed || !todayHours.periods_json?.length) {
      return { known: true, isOpen: false };
    }
    const isWithin = todayHours.periods_json.some((p) => {
      const [oh, om] = p.open.split(":").map(Number);
      const [ch, cm] = p.close.split(":").map(Number);
      return curMins >= oh * 60 + om && curMins < ch * 60 + cm;
    });
    return { known: true, isOpen: isWithin };
  } catch {
    return { known: false, isOpen: false };
  }
}

export default function CafeVisitUsSection({
  data,
  hours,
  closedDates,
  motionPreset,
}: CafeVisitUsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const revealedOnceRef = useRef(false);

  const [openStatus, setOpenStatus] = useState<{
    known: boolean;
    isOpen: boolean;
    reason?: string;
  }>({ known: false, isOpen: false });

  const isMotionOn = motionPreset !== "off" && data.animationEnabled !== false;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      setOpenStatus(getVenueOpenState(data.timezone, hours, closedDates));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [data.timezone, hours, closedDates]);

  useEffect(() => {
    if (!isMotionOn || !receiptRef.current || revealedOnceRef.current) return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();

    mm.add(
      { reduceMotion: "(prefers-reduced-motion: reduce)" },
      (context) => {
        const { reduceMotion } = context.conditions as { reduceMotion: boolean };
        if (reduceMotion || !receiptRef.current) return;
        gsap.fromTo(
          receiptRef.current,
          { y: 18, autoAlpha: 0.25 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.45,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 82%",
              once: true,
              onEnter: () => {
                revealedOnceRef.current = true;
              },
            },
          }
        );
      },
      sectionRef
    );
    return () => mm.revert();
  }, [isMotionOn]);

  const validMapUrl =
    data.mapUrl && /^https:\/\/.+/i.test(data.mapUrl.trim()) ? data.mapUrl.trim() : "";

  return (
    <section
      id="visit-us"
      ref={sectionRef}
      tabIndex={-1}
      className="bg-[#122B21] text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-white/10 focus:outline-none"
    >
      <div className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-white">
            {data.heading}
          </h2>
          {data.addressLine && (
            <p className="text-base leading-relaxed text-white/85">{data.addressLine}</p>
          )}
          {validMapUrl && (
            <div className="pt-1">
              <a
                href={validMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-full bg-[#F5C724] hover:bg-[#fed93c] px-6 py-3 min-h-[46px] text-sm font-bold text-[#122B21] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C724]"
              >
                {data.directionsLabel || "Get Directions"}
              </a>
            </div>
          )}
        </div>

        {/* Selectable HTML Receipt */}
        <div className="lg:col-span-7">
          <div
            ref={receiptRef}
            className="mx-auto max-w-xl rounded-2xl border border-[#122B21]/15 bg-[#FAF6EC] text-[#122B21] p-6 sm:p-8 shadow-2xl space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#122B21]/25 pb-4">
              <div className="font-editorial text-2xl font-semibold tracking-wide text-[#122B21]">
                {data.brandLine || "PORUNAI CAFÉ"}
              </div>
              {openStatus.known && (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                    openStatus.isOpen
                      ? "bg-[#122B21] text-[#F5C724]"
                      : "bg-[#122B21]/10 text-[#122B21]"
                  }`}
                >
                  {openStatus.reason
                    ? `${data.closedNowLabel || "Closed"} · ${openStatus.reason}`
                    : openStatus.isOpen
                    ? data.openNowLabel || "Open Now"
                    : data.closedNowLabel || "Closed Today"}
                </span>
              )}
            </div>

            {data.addressLine && (
              <div className="text-sm leading-relaxed text-[#122B21]/90">{data.addressLine}</div>
            )}

            <div className="space-y-2 border-t border-dashed border-[#122B21]/25 pt-4">
              <div className="text-xs font-bold uppercase tracking-widest text-[#122B21]/70">
                {data.hoursHeading || "Opening Hours"}
              </div>
              <dl className="space-y-1.5 text-sm">
                {hours.map((h) => (
                  <div
                    key={h.id}
                    className="grid grid-cols-[minmax(0,1fr)_max-content] gap-4 items-baseline"
                  >
                    <dt className="font-medium text-[#122B21]">{h.day_label_en}</dt>
                    <dd className="tabular-nums text-[#122B21]/85 whitespace-nowrap">
                      {h.is_closed || !h.periods_json?.length
                        ? data.closedLabel || "Closed"
                        : h.periods_json.map((p) => `${p.open} – ${p.close}`).join(", ")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {closedDates.length > 0 && (
              <div className="space-y-1.5 border-t border-dashed border-[#122B21]/25 pt-4">
                <div className="text-xs font-bold uppercase tracking-widest text-[#122B21]/70">
                  Holiday Closures
                </div>
                <ul className="space-y-1 text-sm text-[#122B21]/85">
                  {closedDates.map((c) => (
                    <li key={c.id}>
                      <span className="tabular-nums font-semibold">{c.closed_date.slice(0, 10)}</span>
                      {c.reason_en ? ` — ${c.reason_en}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {data.receiptFooter && (
              <div className="border-t border-dashed border-[#122B21]/25 pt-4 text-xs text-[#122B21]/75">
                {data.receiptFooter}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
