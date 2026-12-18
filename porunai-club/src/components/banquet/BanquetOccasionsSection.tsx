"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight } from "lucide-react";
import EditorialHeading from "@/components/coworking/EditorialHeading";
import { BanquetOccasionItem, BanquetOccasionsData } from "./banquetTypes";

gsap.registerPlugin(ScrollTrigger);

interface BanquetOccasionsSectionProps {
  data: BanquetOccasionsData;
  selectedOccasion: string;
  onSelectOccasion: (title: string) => void;
  onEnquireOccasion: (item: BanquetOccasionItem) => void;
}

export default function BanquetOccasionsSection({
  data,
  selectedOccasion,
  onSelectOccasion,
  onEnquireOccasion,
}: BanquetOccasionsSectionProps) {
  const items = useMemo(
    () =>
      (data.items || [])
        .filter((x) => x.isVisible !== false)
        .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)),
    [data.items]
  );

  const sectionRef = useRef<HTMLElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!selectedOccasion || items.length === 0) return;
    const found = items.findIndex(
      (i) => i.title.toLowerCase() === selectedOccasion.toLowerCase()
    );
    if (found >= 0) setActiveIdx(found);
  }, [selectedOccasion, items]);

  // Pinned Scroll-Driven Invitation Progression (Desktop & Mobile)
  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec || items.length <= 1) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const st = ScrollTrigger.create({
        trigger: sec,
        start: "top top",
        end: () => `+=${items.length * 42}%`,
        pin: true,
        scrub: 0.55,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const idx = Math.min(
            items.length - 1,
            Math.max(0, Math.floor(self.progress * items.length * 0.999))
          );
          setActiveIdx((prev) => (prev === idx ? prev : idx));
        },
      });
      stRef.current = st;
      return () => {
        st.kill();
        stRef.current = null;
      };
    });

    return () => mm.revert();
  }, [items.length]);

  const safeIdx = items.length > 0 ? Math.min(activeIdx, items.length - 1) : 0;
  const activeItem = items[safeIdx] || null;

  // Preload adjacent hall images
  useEffect(() => {
    if (items.length === 0 || typeof window === "undefined") return;
    const nextItem = items[(safeIdx + 1) % items.length];
    const prevItem = items[(safeIdx - 1 + items.length) % items.length];
    [nextItem, prevItem].forEach((it) => {
      if (!it?.hallPreviewUrl) return;
      const img = new Image();
      img.src = it.hallPreviewUrl;
    });
  }, [safeIdx, items]);

  const selectIndex = useCallback(
    (idx: number) => {
      if (items.length === 0) return;
      const normalized = (idx + items.length) % items.length;
      setActiveIdx(normalized);
      const chosen = items[normalized];
      if (chosen) onSelectOccasion(chosen.title);
    },
    [items, onSelectOccasion]
  );

  if (items.length === 0 || !activeItem) return null;

  return (
    <section
      ref={sectionRef}
      id="banquet-occasions"
      aria-label="Occasions and Hall Transformation"
      className="min-h-[100svh] flex flex-col justify-center bg-[#122B21] text-white pt-24 pb-12 sm:pt-28 sm:pb-16 px-4 sm:px-8 border-t border-white/10 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-[1480px] space-y-6 sm:space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <EditorialHeading
            prefix={data.heading || "Find Your"}
            highlight={data.highlightedText || "Occasion."}
            subtitle={data.description}
            headingClassName="font-[var(--font-display)] text-[clamp(30px,4.5vw,68px)]"
            subtitleClassName="text-sm sm:text-base mt-2"
          />
          <span className="text-xs font-bold tracking-wider text-[#F5C724] tabular-nums shrink-0">
            {String(safeIdx + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* LEFT: Fanned Physical Invitation Cards (2:3 Portrait Ratio) */}
          <div className="lg:col-span-5 flex flex-col items-center space-y-4">
            <div
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current == null) return;
                const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                if (Math.abs(dx) > 40) selectIndex(safeIdx + (dx < 0 ? 1 : -1));
                touchStartX.current = null;
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") selectIndex(safeIdx + 1);
                if (e.key === "ArrowLeft") selectIndex(safeIdx - 1);
              }}
              className="relative h-[340px] sm:h-[440px] w-full max-w-[360px] flex items-center justify-center select-none"
            >
              {items.map((item, idx) => {
                const offset = idx - safeIdx;
                const rel =
                  offset > items.length / 2
                    ? offset - items.length
                    : offset < -items.length / 2
                    ? offset + items.length
                    : offset;
                const isActive = rel === 0;
                const rotateDeg = rel * 4.5;
                const translateX = rel * 24;
                const translateY = Math.abs(rel) * 9;
                const zIndex = 30 - Math.abs(rel) * 5;
                const opacity = isActive ? 1 : Math.max(0.6, 1 - Math.abs(rel) * 0.18);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectIndex(idx)}
                    aria-pressed={isActive}
                    aria-label={`Select ${item.title} invitation`}
                    style={{
                      transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotateDeg}deg)`,
                      zIndex,
                      opacity,
                      transition:
                        "transform 580ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease",
                    }}
                    className={`absolute w-[216px] sm:w-[276px] aspect-[2/3] rounded-2xl overflow-hidden border text-left shadow-[0_24px_54px_rgba(7,19,14,0.65)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C724] bg-[#122B21] ${
                      isActive
                        ? "border-[#F5C724] ring-1 ring-[#F5C724]/50"
                        : "border-white/20 hover:border-[#F5C724]/60"
                    }`}
                  >
                    <img
                      src={item.artworkUrl}
                      alt={`${item.title} Invitation`}
                      className="absolute inset-0 h-full w-full object-cover opacity-[0.9]"
                      draggable={false}
                    />
                    <div className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#0B1B14]/95 via-[#0B1B14]/82 to-transparent" />

                    <div className="relative z-10 flex h-full flex-col justify-end p-4 sm:p-5">
                      <div className="flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-[var(--font-display)] text-xl sm:text-2xl font-bold text-white leading-tight">
                            {item.title}
                          </h3>
                          <p className="text-[11px] sm:text-xs text-[#F5C724] font-medium mt-0.5 line-clamp-1">
                            {item.subtitle}
                          </p>
                          {item.capacity ? (
                            <p className="text-[10px] sm:text-[11px] text-white/75 mt-0.5">
                              {item.capacity}
                            </p>
                          ) : null}
                        </div>
                        <img
                          src="/banquet/01-hero/goat.svg"
                          alt=""
                          className="h-6 w-6 sm:h-7 sm:w-7 shrink-0 object-contain opacity-90"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => selectIndex(safeIdx - 1)}
                aria-label="Previous occasion"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#0B1B14]/80 text-white hover:border-[#F5C724] hover:text-[#F5C724] transition cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-1.5">
                {items.map((it, idx) => (
                  <button
                    key={`occ-dot-${it.id}`}
                    type="button"
                    aria-label={`Select ${it.title}`}
                    onClick={() => selectIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === safeIdx ? "w-6 bg-[#F5C724]" : "w-2 bg-white/30"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => selectIndex(safeIdx + 1)}
                aria-label="Next occasion"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#0B1B14]/80 text-white hover:border-[#F5C724] hover:text-[#F5C724] transition cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* RIGHT: Live Banquet Hall Transformation Preview */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-white/15 bg-[#122B21] shadow-[0_28px_70px_rgba(7,19,14,0.6)]">
              {items.map((item, idx) => {
                const isShown = idx === safeIdx;
                return (
                  <div
                    key={`hall-${item.id}`}
                    style={{
                      opacity: isShown ? 1 : 0,
                      transform: isShown ? "scale(1)" : "scale(1.025)",
                      transition:
                        "opacity 650ms cubic-bezier(0.22, 1, 0.36, 1), transform 850ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                    className="absolute inset-0 will-change-transform"
                  >
                    <img
                      src={item.hallPreviewUrl}
                      alt={`${item.title} Banquet Hall Arrangement`}
                      className="h-full w-full object-cover object-center opacity-[0.88]"
                      loading={idx === 0 ? "eager" : "lazy"}
                    />
                    <div className="absolute inset-0 bg-[#122B21]/14" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1B14]/75 via-transparent to-transparent" />
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-[var(--font-display)] text-2xl sm:text-3xl font-bold text-white">
                    {activeItem.title}
                  </h3>
                  {activeItem.capacity ? (
                    <span className="rounded-full border border-[#F5C724]/45 bg-[#0B1B14]/80 px-3 py-0.5 text-xs font-semibold text-[#F5C724]">
                      {activeItem.capacity}
                    </span>
                  ) : null}
                </div>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  {activeItem.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onEnquireOccasion(activeItem)}
                className="group shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[#F5C724] px-6 py-3 text-sm font-extrabold text-[#122B21] shadow-[0_12px_30px_rgba(7,19,14,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FED93C] hover:shadow-[0_14px_34px_rgba(245,199,36,0.3)] active:scale-[0.98] cursor-pointer"
              >
                <span>Enquire on WhatsApp</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
