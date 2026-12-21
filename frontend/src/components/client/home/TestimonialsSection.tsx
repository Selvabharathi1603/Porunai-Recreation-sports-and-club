"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Award,
  BadgeCheck,
  Briefcase,
  Coffee,
  ExternalLink,
  MessageSquareQuote,
  Pause,
  Play,
  Star,
  Trophy,
  Waves,
} from "lucide-react";
import { useToast } from "@/components/shared/ToastContext";
import {
  DEFAULT_HOME_MOTION_SETTINGS,
  HomeMotionSettings,
} from "@/types/homeCms";

const API_BASE = API_BASE_URL;

interface TestimonialItem {
  id: string;
  source: "GOOGLE_GBP" | "MANUAL";
  author_name: string;
  author_avatar_url?: string | null;
  author_subtitle?: string | null;
  rating: number;
  amenity_tag: string;
  quote: string;
  is_featured: boolean;
}

const DEFAULT_AMENITY_FILTERS = ["Turf", "Pool", "Co-Working", "Banquet", "Cafe"];

function getArenaMeta(tag: string) {
  const key = tag.trim().toLowerCase();
  if (key.includes("turf")) {
    return {
      Icon: Trophy,
      label: "Porunai Turf",
      badgeClass: "border-[#F5C724]/45 bg-[#122B21] text-[#F5C724]",
    };
  }
  if (key.includes("pool") || key.includes("swim")) {
    return {
      Icon: Waves,
      label: "Saltwater Pool",
      badgeClass: "border-emerald-300/35 bg-[#0f2922] text-emerald-200",
    };
  }
  if (key.includes("work")) {
    return {
      Icon: Briefcase,
      label: "Riverside Co-Work",
      badgeClass: "border-[#F7F4EB]/30 bg-[#143025] text-[#F7F4EB]",
    };
  }
  if (key.includes("banquet") || key.includes("hall")) {
    return {
      Icon: Award,
      label: "Banquet Hall",
      badgeClass: "border-[#F5C724]/40 bg-[#193829] text-[#ffd644]",
    };
  }
  if (key.includes("cafe") || key.includes("coffee")) {
    return {
      Icon: Coffee,
      label: "Club Cafe",
      badgeClass: "border-amber-200/35 bg-[#163024] text-amber-200",
    };
  }
  return {
    Icon: Award,
    label: tag,
    badgeClass: "border-[#F5C724]/35 bg-[#122B21] text-[#F5C724]",
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TestimonialsSection({
  motionSettings = DEFAULT_HOME_MOTION_SETTINGS,
}: {
  motionSettings?: HomeMotionSettings;
}) {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<TestimonialItem[]>([]);
  const [amenityTags, setAmenityTags] = useState<string[]>(DEFAULT_AMENITY_FILTERS);
  const [mode, setMode] = useState<string>("BOTH_HYBRID");
  const [googleRating, setGoogleRating] = useState<number>(4.9);
  const [googleCount, setGoogleCount] = useState<number>(142);
  const [writeUrl, setWriteUrl] = useState<string>("https://g.page/r/");
  const [activeTag, setActiveTag] = useState<string>("All");
  const [loading, setLoading] = useState<boolean>(true);
  const [paused, setPaused] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const offsetRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; startOffset: number } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener("change", sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/testimonials`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        if (Array.isArray(data.amenityTags) && data.amenityTags.length > 0) {
          setAmenityTags(data.amenityTags);
        }
        if (data.mode) setMode(data.mode);
        if (typeof data.googleRating === "number") setGoogleRating(data.googleRating);
        if (typeof data.googleReviewCount === "number") setGoogleCount(data.googleReviewCount);
        if (data.writeReviewUrl) setWriteUrl(data.writeReviewUrl);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filterList = ["All", ...amenityTags];

  const filtered =
    activeTag === "All"
      ? reviews
      : reviews.filter((r) => r.amenity_tag.toLowerCase() === activeTag.toLowerCase());

  const loopItems = filtered.length > 1 ? [...filtered, ...filtered] : filtered;

  const speedPxPerSec =
    motionSettings.testimonialSpeed === "slow"
      ? 24
      : motionSettings.testimonialSpeed === "brisk"
      ? 62
      : 42;

  const streamActive =
    !reducedMotion &&
    motionSettings.intensity !== "off" &&
    motionSettings.testimonialsMotion !== false;

  // Quiet horizontal stream with soft central contrast emphasis (no particle canvas)
  useEffect(() => {
    offsetRef.current = 0;
    if (trackRef.current) {
      trackRef.current.style.transform = "translate3d(0px, 0, 0)";
    }
    if (loopItems.length === 0) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const stage = stageRef.current;
      const track = trackRef.current;

      if (stage && track) {
        const halfWidth = filtered.length > 1 ? track.scrollWidth / 2 : 0;
        if (
          filtered.length > 1 &&
          streamActive &&
          !pausedRef.current &&
          !dragStartRef.current &&
          !document.hidden &&
          halfWidth > 0
        ) {
          offsetRef.current += dt * speedPxPerSec;
          if (offsetRef.current >= halfWidth) {
            offsetRef.current -= halfWidth;
          }
          track.style.transform = `translate3d(-${offsetRef.current.toFixed(1)}px, 0, 0)`;
        }

        const stageRect = stage.getBoundingClientRect();
        const centerX = stageRect.left + stageRect.width / 2;

        for (let i = 0; i < loopItems.length; i++) {
          const card = cardRefs.current[i];
          if (!card) continue;
          const rect = card.getBoundingClientRect();
          const cardCenter = rect.left + rect.width / 2;
          const dist = Math.abs(cardCenter - centerX);
          const isCentral = dist < rect.width * 0.55;
          card.style.borderColor = isCentral
            ? "rgba(245, 199, 36, 0.72)"
            : "rgba(245, 199, 36, 0.22)";
          card.style.opacity = isCentral ? "1" : "0.84";
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [loopItems.length, activeTag, filtered.length, streamActive, speedPxPerSec]);

  const stepCarousel = (dir: -1 | 1) => {
    const track = trackRef.current;
    if (!track || filtered.length <= 1) return;
    const halfWidth = track.scrollWidth / 2;
    if (halfWidth <= 0) return;
    const cardStep = 360;
    let nextOffset = offsetRef.current + dir * cardStep;
    while (nextOffset < 0) nextOffset += halfWidth;
    while (nextOffset >= halfWidth) nextOffset -= halfWidth;
    offsetRef.current = nextOffset;
    track.style.transform = `translate3d(-${offsetRef.current.toFixed(1)}px, 0, 0)`;
  };

  const showGoogleHeader = mode === "GOOGLE_ONLY" || mode === "BOTH_HYBRID";

  return (
    <section
      id="testimonials"
      className="py-20 sm:py-28 bg-[#122B21] overflow-x-clip"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl">
            <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white">
              Voices of Our Community
            </h2>
            <p className="text-sm sm:text-base text-[#B5C7BF]">
              Verified reflections from players, swimmers, creators, and families passing through the Porunai spotlight.
            </p>
          </div>

          {showGoogleHeader && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C724]/35 bg-[#17362A]/85 px-4 py-2 text-xs font-bold text-white shadow-sm">
                <Star className="h-4 w-4 fill-[#F5C724] text-[#F5C724]" />
                <span className="tabular-nums">{googleRating.toFixed(1)}</span>
                <span className="text-[#B5C7BF] font-medium">
                  ({googleCount} Google reviews)
                </span>
              </div>

              <a
                href={writeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => showToast("Opening Google review page...", "info")}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-4 py-2 text-xs font-bold text-[#122B21] transition"
              >
                <span>Write a Review</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* DB-Driven Arena Filter Pills + Pause/Resume Text Control */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {filterList.map((tag) => {
              const active = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(tag)}
                  className={`relative rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C724] ${
                    active
                      ? "text-[#122B21]"
                      : "border border-[#F5C724]/20 bg-[#17362A]/75 text-[#d4e0da] hover:text-white hover:border-[#F5C724]/50"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="testimonial-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#F5C724] shadow-md"
                    />
                  )}
                  <span className="relative z-10">{tag}</span>
                </button>
              );
            })}
          </div>

          {filtered.length > 1 && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C724]/40 bg-[#17362A]/80 px-4 py-2 text-xs font-semibold text-[#F5C724] hover:bg-[#1a3f31] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C724]"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? "Resume Stream" : "Pause Stream"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Review Stream / Single Card / Empty State */}
      <div className="mt-10">
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-64 rounded-3xl border border-[#F5C724]/15 bg-[#17362A]/60 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="rounded-3xl border border-[#F5C724]/15 bg-[#17362A]/60 p-10 text-center text-sm text-[#B5C7BF]">
              <MessageSquareQuote className="mx-auto h-8 w-8 text-[#F5C724]/50 mb-2" />
              No reviews found for this arena yet.
            </div>
          </div>
        ) : filtered.length === 1 ? (
          <div className="mx-auto max-w-md px-4 sm:px-8">
            {(() => {
              const rev = filtered[0];
              const arena = getArenaMeta(rev.amenity_tag);
              const ArenaIcon = arena.Icon;
              const stars = Math.max(1, Math.min(5, Math.round(rev.rating || 5)));
              return (
                <div className="rounded-3xl border border-[#F5C724]/55 bg-gradient-to-br from-[#193b2e] via-[#122B21] to-[#0B1B14] p-6 sm:p-7 flex flex-col justify-between gap-4 shadow-[0_22px_50px_rgba(0,0,0,0.45)]">
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold tracking-wide ${arena.badgeClass}`}>
                        <ArenaIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{arena.label}</span>
                      </span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: stars }).map((_, sIdx) => (
                          <Star key={sIdx} className="h-3.5 w-3.5 fill-[#F5C724] text-[#F5C724]" />
                        ))}
                      </div>
                    </div>
                    <p className="font-editorial italic text-lg sm:text-xl text-[#F7F4EB] leading-snug">
                      &ldquo;{rev.quote}&rdquo;
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                    <div className="text-xs font-bold text-white">{rev.author_name}</div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1B14]/85 border border-[#F5C724]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#F5C724]">
                      <BadgeCheck className="h-3 w-3" />
                      <span>{rev.source === "GOOGLE_GBP" ? "Google Review" : "Member"}</span>
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <div
            ref={stageRef}
            tabIndex={0}
            aria-label="Community reviews stream. Use left or right arrow keys to step."
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                stepCarousel(1);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                stepCarousel(-1);
              }
            }}
            onMouseEnter={() => {
              pausedRef.current = true;
            }}
            onMouseLeave={() => {
              pausedRef.current = paused;
            }}
            onFocus={() => {
              pausedRef.current = true;
            }}
            onBlur={() => {
              pausedRef.current = paused;
            }}
            onPointerDown={(e) => {
              dragStartRef.current = { x: e.clientX, startOffset: offsetRef.current };
              pausedRef.current = true;
            }}
            onPointerMove={(e) => {
              if (!dragStartRef.current || !trackRef.current) return;
              const halfWidth = trackRef.current.scrollWidth / 2;
              if (halfWidth <= 0) return;
              const dx = dragStartRef.current.x - e.clientX;
              let next = dragStartRef.current.startOffset + dx;
              while (next < 0) next += halfWidth;
              while (next >= halfWidth) next -= halfWidth;
              offsetRef.current = next;
              trackRef.current.style.transform = `translate3d(-${next.toFixed(1)}px, 0, 0)`;
            }}
            onPointerUp={() => {
              dragStartRef.current = null;
              pausedRef.current = paused;
            }}
            onPointerCancel={() => {
              dragStartRef.current = null;
              pausedRef.current = paused;
            }}
            style={{ touchAction: "pan-y" }}
            className="relative w-full min-h-[300px] sm:min-h-[330px] overflow-hidden flex items-center cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C724]"
          >
            <div
              ref={trackRef}
              className="flex items-stretch gap-6 will-change-transform pl-6"
            >
              {loopItems.map((rev, idx) => {
                const arena = getArenaMeta(rev.amenity_tag);
                const ArenaIcon = arena.Icon;
                const stars = Math.max(1, Math.min(5, Math.round(rev.rating || 5)));

                return (
                  <div
                    key={`${rev.id}-${idx}`}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    className="w-[300px] sm:w-[390px] min-h-[265px] shrink-0 rounded-3xl border border-[#F5C724]/30 bg-gradient-to-br from-[#193b2e] via-[#122B21] to-[#0B1B14] p-6 sm:p-7 flex flex-col justify-between shadow-[0_20px_44px_rgba(0,0,0,0.45)] transition-[opacity,border-color] duration-300"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold tracking-wide ${arena.badgeClass}`}
                        >
                          <ArenaIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>{arena.label}</span>
                        </span>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: stars }).map((_, sIdx) => (
                            <Star
                              key={sIdx}
                              className="h-3.5 w-3.5 fill-[#F5C724] text-[#F5C724]"
                            />
                          ))}
                        </div>
                      </div>

                      <p className="font-editorial italic text-lg sm:text-xl text-[#F7F4EB] leading-snug">
                        &ldquo;{rev.quote}&rdquo;
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-white/10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {rev.author_avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={rev.author_avatar_url}
                            alt={rev.author_name}
                            className="h-8 w-8 rounded-full object-cover border border-[#F5C724]/45 shrink-0"
                            loading="lazy"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded-full border border-[#F5C724]/45 bg-[#0B1B14] text-[#F5C724] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                            {getInitials(rev.author_name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {rev.author_name}
                          </div>
                          {rev.author_subtitle && (
                            <div className="text-[11px] text-[#B5C7BF] truncate">
                              {rev.author_subtitle}
                            </div>
                          )}
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1B14]/85 border border-[#F5C724]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#F5C724] shrink-0">
                        <BadgeCheck className="h-3 w-3" />
                        <span>{rev.source === "GOOGLE_GBP" ? "Google Review" : "Member"}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
