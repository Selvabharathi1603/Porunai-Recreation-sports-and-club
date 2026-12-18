"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";
import EditorialHeading from "@/components/coworking/EditorialHeading";
import { BanquetGalleryData, BanquetGalleryItem } from "./banquetTypes";

gsap.registerPlugin(ScrollTrigger);

interface BanquetGallerySectionProps {
  data: BanquetGalleryData;
  onSelectSetup: (item: BanquetGalleryItem) => void;
}

export default function BanquetGallerySection({
  data,
  onSelectSetup,
}: BanquetGallerySectionProps) {
  const categories = data.categories?.length
    ? data.categories
    : ["All", "Weddings", "Corporate", "Private Parties", "Decor"];

  const allItems = useMemo(
    () =>
      (data.items || [])
        .filter((x) => x.isVisible !== false)
        .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)),
    [data.items]
  );

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const filteredItems = useMemo(() => {
    if (selectedCategory === "All") return allItems;
    return allItems.filter(
      (x) => x.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [allItems, selectedCategory]);

  const pocketRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [userControlled, setUserControlled] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Desktop Scroll-Driven Pocket Fan-Out
  useEffect(() => {
    const el = pocketRef.current;
    if (!el || filteredItems.length <= 1) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top 72%",
        end: "bottom 28%",
        scrub: 0.4,
        onUpdate: (self) => {
          if (userControlled) return;
          const idx = Math.min(
            filteredItems.length - 1,
            Math.max(0, Math.floor(self.progress * filteredItems.length * 0.999))
          );
          setActiveIdx((prev) => (prev === idx ? prev : idx));
        },
      });
      return () => st.kill();
    });

    return () => mm.revert();
  }, [filteredItems.length, userControlled]);

  const safeIdx =
    filteredItems.length > 0 ? Math.min(activeIdx, filteredItems.length - 1) : 0;
  const activeItem = filteredItems[safeIdx] || null;

  const step = useCallback(
    (dir: 1 | -1) => {
      if (filteredItems.length === 0) return;
      setUserControlled(true);
      setActiveIdx((prev) => (prev + dir + filteredItems.length) % filteredItems.length);
    },
    [filteredItems.length]
  );

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    setTimeout(() => triggerRef.current?.focus(), 30);
  }, []);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, closeLightbox, step]);

  if (allItems.length === 0) return null;

  return (
    <section
      id="banquet-gallery"
      aria-label="Interactive Event Gallery"
      className="bg-[#0B1B14] text-white py-16 sm:py-24 lg:py-28 px-4 sm:px-8 border-t border-white/10 overflow-x-clip"
    >
      <div className="mx-auto max-w-7xl space-y-10">
        <EditorialHeading
          align="center"
          prefix={data.heading || "Beautiful Moments."}
          highlight={data.highlightedText || "Timeless Memories."}
          subtitle={data.description}
          headingClassName="font-[var(--font-display)] text-[clamp(34px,5vw,76px)]"
        />

        {/* Category Filter Pills (min-h-44px) */}
        <div className="flex flex-wrap justify-center gap-2">
          {categories.map((cat) => {
            const active = cat === selectedCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setActiveIdx(0);
                  setUserControlled(false);
                }}
                className={`min-h-[44px] relative rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "text-[#122B21]"
                    : "text-white/80 hover:text-white border border-white/15 bg-[#122B21]/60"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="banquet-gallery-cat"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#F5C724]"
                  />
                ) : null}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        {/* Archival Photograph Pocket + Fanned Memories */}
        {activeItem ? (
          <div ref={pocketRef} className="mx-auto max-w-5xl space-y-6">
            <div
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current == null) return;
                const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
                touchStartX.current = null;
              }}
              className="relative mx-auto w-full max-w-4xl pt-10 sm:pt-14 pb-6 px-4 sm:px-10 rounded-3xl border border-[#F5C724] bg-[#122B21]/90 shadow-[0_28px_70px_rgba(7,19,14,0.65)] overflow-hidden"
            >
              <img
                src="/banquet/05-gallery/pocket-back.svg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
              />

              {/* Fanned Photo Stack Emerging From Pocket */}
              <div className="relative h-[260px] sm:h-[420px] flex items-center justify-center">
                {filteredItems.map((item, idx) => {
                  const offset = idx - safeIdx;
                  const rel =
                    offset > filteredItems.length / 2
                      ? offset - filteredItems.length
                      : offset < -filteredItems.length / 2
                      ? offset + filteredItems.length
                      : offset;
                  const isCenter = rel === 0;
                  const rot = Math.max(-8, Math.min(8, rel * 3.5));
                  const tx = rel * 44;
                  const ty = Math.abs(rel) * 14;
                  const z = 30 - Math.abs(rel) * 4;
                  const op = isCenter ? 1 : Math.max(0.45, 1 - Math.abs(rel) * 0.22);

                  return (
                    <button
                      key={item.id}
                      ref={isCenter ? triggerRef : undefined}
                      type="button"
                      onClick={() => {
                        if (isCenter) setLightboxOpen(true);
                        else {
                          setUserControlled(true);
                          setActiveIdx(idx);
                        }
                      }}
                      aria-label={isCenter ? `Expand ${item.title}` : `Select ${item.title}`}
                      style={{
                        transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${
                          isCenter ? 1 : 0.92
                        })`,
                        zIndex: z,
                        opacity: op,
                        transition:
                          "transform 580ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease",
                      }}
                      className={`group absolute w-[88%] sm:w-[74%] aspect-[16/10] overflow-hidden rounded-2xl border bg-[#122B21] shadow-2xl cursor-pointer ${
                        isCenter ? "border-[#F5C724]" : "border-white/20"
                      }`}
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.altText || item.title}
                        style={{ objectPosition: item.focalPosition || "50% 50%" }}
                        className="h-full w-full object-cover opacity-[0.88] transition-transform duration-700 group-hover:scale-[1.03]"
                        loading={isCenter ? "eager" : "lazy"}
                      />
                      <div className="pointer-events-none absolute inset-0 bg-[#122B21]/12" />
                      {isCenter ? (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0B1B14]/80 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-white">
                          <Expand className="h-3 w-3 text-[#F5C724]" /> Expand
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Frosted Front Pocket Lip + Goat Crest */}
              <div className="relative z-40 -mx-4 sm:-mx-10 -mb-6 mt-2 border-t border-[#F5C724]/40 bg-[#0B1B14]/85 backdrop-blur-md px-5 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <img
                    src="/banquet/01-hero/goat.svg"
                    alt=""
                    className="h-8 w-8 object-contain shrink-0 mt-0.5"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[#F5C724] tabular-nums">
                        {String(safeIdx + 1).padStart(2, "0")} /{" "}
                        {String(filteredItems.length).padStart(2, "0")}
                      </span>
                      <span className="text-xs text-white/65">· {activeItem.category}</span>
                    </div>
                    <h3 className="font-[var(--font-display)] text-xl sm:text-2xl font-bold text-white">
                      {activeItem.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/75 mt-0.5">{activeItem.caption}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous photo"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#122B21] text-white hover:border-[#F5C724] hover:text-[#F5C724] transition cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next photo"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#122B21] text-white hover:border-[#F5C724] hover:text-[#F5C724] transition cursor-pointer"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSetup(activeItem)}
                    className="group min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#F5C724] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#122B21] hover:bg-[#FED93C] transition cursor-pointer"
                  >
                    <span>Book a Similar Setup</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Full-Screen Accessible Lightbox */}
      {lightboxOpen && activeItem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={closeLightbox}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current == null) return;
            const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
            if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
            touchStartX.current = null;
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1B14]/95 backdrop-blur-xl p-4 sm:p-8"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-5xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#F5C724] tabular-nums">
                {String(safeIdx + 1).padStart(2, "0")} /{" "}
                {String(filteredItems.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close lightbox"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#122B21] text-white hover:border-[#F5C724] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#122B21] aspect-[16/10]">
              <img
                src={activeItem.imageUrl}
                alt={activeItem.altText || activeItem.title}
                className="h-full w-full object-contain opacity-[0.92]"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-[var(--font-display)] text-2xl font-bold text-white">
                  {activeItem.title}
                </h3>
                <p className="text-sm text-white/75">{activeItem.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  closeLightbox();
                  onSelectSetup(activeItem);
                }}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#F5C724] px-5 py-2.5 text-sm font-extrabold text-[#122B21] cursor-pointer shrink-0"
              >
                <span>Book a Similar Setup</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
