"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, MessageSquareQuote, Pause, Play, Star } from "lucide-react";
import { useToast } from "@/components/ui/ToastContext";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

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

const AMENITY_FILTERS = ["All", "Turf", "Pool", "Co-Working", "Banquet", "Cafe"];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
}

export default function TestimonialsSection() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<TestimonialItem[]>([]);
  const [mode, setMode] = useState<string>("BOTH_HYBRID");
  const [googleRating, setGoogleRating] = useState<number>(4.9);
  const [googleCount, setGoogleCount] = useState<number>(142);
  const [writeUrl, setWriteUrl] = useState<string>("https://g.page/r/");
  const [activeTag, setActiveTag] = useState<string>("All");
  const [loading, setLoading] = useState<boolean>(true);
  const [paused, setPaused] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const crystalRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rawRefs = useRef<(HTMLDivElement | null)[]>([]);
  const offsetRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);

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

  const filtered =
    activeTag === "All"
      ? reviews
      : reviews.filter((r) => r.amenity_tag.toLowerCase() === activeTag.toLowerCase());

  const loopItems = filtered.length > 0 ? [...filtered, ...filtered] : [];

  // Continuous horizontal conveyor + scanner beam clip-path + gold ember particles
  useEffect(() => {
    if (loopItems.length === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const particles: Particle[] = [];
    let rafId = 0;
    let lastTs = performance.now();
    offsetRef.current = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const stage = stageRef.current;
      const track = trackRef.current;
      const canvas = canvasRef.current;

      if (stage && track) {
        const halfWidth = track.scrollWidth / 2;
        if (!pausedRef.current && !prefersReduced && halfWidth > 0) {
          offsetRef.current += dt * 52;
          if (offsetRef.current >= halfWidth) {
            offsetRef.current -= halfWidth;
          }
          track.style.transform = `translate3d(-${offsetRef.current.toFixed(1)}px, 0, 0)`;
        }

        const stageRect = stage.getBoundingClientRect();
        const scannerX = stageRect.left + stageRect.width * 0.45;

        // Clip each card along the vertical gold scanner beam
        for (let i = 0; i < loopItems.length; i++) {
          const crys = crystalRefs.current[i];
          const raw = rawRefs.current[i];
          if (!crys || !raw) continue;
          const cardRect = crys.getBoundingClientRect();
          const relPct = Math.max(
            0,
            Math.min(100, ((scannerX - cardRect.left) / Math.max(1, cardRect.width)) * 100)
          );
          crys.style.clipPath = `inset(0 0 0 ${relPct.toFixed(1)}%)`;
          raw.style.clipPath = `inset(0 ${(100 - relPct).toFixed(1)}% 0 0)`;
        }

        // Gold ember particles along the scanner beam
        if (canvas) {
          if (canvas.width !== stageRect.width || canvas.height !== stageRect.height) {
            canvas.width = Math.max(1, Math.floor(stageRect.width));
            canvas.height = Math.max(1, Math.floor(stageRect.height));
          }
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const beamLocalX = canvas.width * 0.45;

            if (!prefersReduced) {
              for (let s = 0; s < 3; s++) {
                particles.push({
                  x: beamLocalX + (Math.random() - 0.5) * 6,
                  y: 28 + Math.random() * Math.max(20, canvas.height - 56),
                  vx: 25 + Math.random() * 65,
                  vy: (Math.random() - 0.5) * 35,
                  size: 1.1 + Math.random() * 2.2,
                  alpha: 0.75 + Math.random() * 0.25,
                  decay: 0.9 + Math.random() * 1.1,
                });
              }
            }

            for (let pIdx = particles.length - 1; pIdx >= 0; pIdx--) {
              const p = particles[pIdx];
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.alpha -= p.decay * dt;
              if (p.alpha <= 0 || p.x > beamLocalX + 160) {
                particles.splice(pIdx, 1);
                continue;
              }
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(245, 199, 36, ${p.alpha.toFixed(2)})`;
              ctx.fill();
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [loopItems.length, activeTag]);

  const showGoogleHeader = mode === "GOOGLE_ONLY" || mode === "BOTH_HYBRID";

  return (
    <section
      id="testimonials"
      className="py-20 sm:py-28 bg-gradient-to-b from-[#0b1b14] via-[#122B21] to-[#0b1b14] border-t border-[#F5C724]/15 overflow-x-clip"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl">
            <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white">
              Voices of Our Community
            </h2>
            <p className="text-sm sm:text-base text-[#B5C7BF]">
              Verified reflections from members and guests passing through the Porunai lens.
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
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-4 py-2 text-xs font-bold text-[#081116] transition"
              >
                <span>Write a Review</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Filter Pills + Pause/Play Control */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {AMENITY_FILTERS.map((tag) => {
              const active = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setActiveTag(tag);
                    showToast(`Showing ${tag} reviews`, "info");
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-[#F5C724] text-[#081116] shadow-md"
                      : "border border-[#F5C724]/20 bg-[#17362A]/75 text-[#d4e0da] hover:text-white hover:border-[#F5C724]/50"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {filtered.length > 0 && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C724]/40 bg-[#17362A]/80 px-3.5 py-2 text-xs font-semibold text-[#F5C724] hover:bg-[#1a3f31] transition cursor-pointer"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? "Resume Stream" : "Pause Stream"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Scanner Beam & Gold Ember Particle Stage */}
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
              No reviews found for this filter.
            </div>
          </div>
        ) : (
          <div
            ref={stageRef}
            onMouseEnter={() => {
              pausedRef.current = true;
            }}
            onMouseLeave={() => {
              pausedRef.current = paused;
            }}
            className="relative w-full h-[330px] sm:h-[360px] overflow-hidden flex items-center"
          >
            {/* Conveyor Track */}
            <div
              ref={trackRef}
              className="flex items-center gap-6 will-change-transform pl-6"
            >
              {loopItems.map((rev, idx) => (
                <div
                  key={`${rev.id}-${idx}`}
                  className="relative w-[310px] sm:w-[390px] h-[270px] sm:h-[290px] shrink-0"
                >
                  {/* LEFT LAYER: Raw Markup View (clipped right of scanner beam) */}
                  <div
                    ref={(el) => {
                      rawRefs.current[idx] = el;
                    }}
                    className="absolute inset-0 rounded-3xl border border-[#F5C724]/15 bg-[#0e221a]/90 p-5 sm:p-6 font-mono text-[11px] leading-relaxed text-[#7fa093] overflow-hidden select-none"
                  >
                    <div className="text-[#F5C724]/60">
                      {`<!-- verified:${rev.source.toLowerCase()} -->`}
                    </div>
                    <div className="mt-1.5 text-[#a7c2b7]">
                      {`<review amenity="${rev.amenity_tag}" stars="${rev.rating}">`}
                    </div>
                    <div className="pl-3 mt-1 text-[#d4e0da]/75 line-clamp-4">
                      {`<quote>${rev.quote}</quote>`}
                    </div>
                    <div className="pl-3 mt-1 text-[#F5C724]/70">
                      {`<member>${rev.author_name}</member>`}
                    </div>
                    <div className="mt-1 text-[#a7c2b7]">{`</review>`}</div>
                  </div>

                  {/* RIGHT LAYER: Crystallized Porunai Card (clipped left of scanner beam) */}
                  <div
                    ref={(el) => {
                      crystalRefs.current[idx] = el;
                    }}
                    className="absolute inset-0 rounded-3xl border border-[#F5C724]/45 bg-gradient-to-br from-[#193b2e] via-[#122B21] to-[#0b1b14] p-6 sm:p-7 flex flex-col justify-between shadow-[0_22px_50px_rgba(0,0,0,0.65)]"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: rev.rating }).map((_, sIdx) => (
                            <Star
                              key={sIdx}
                              className="h-3.5 w-3.5 fill-[#F5C724] text-[#F5C724]"
                            />
                          ))}
                        </div>
                        <span className="rounded-full border border-[#F5C724]/40 bg-[#081116]/85 px-2.5 py-0.5 text-[10px] font-bold text-[#F5C724]">
                          {rev.source === "GOOGLE_GBP" ? "Google Review" : rev.amenity_tag}
                        </span>
                      </div>

                      <p className="font-editorial italic text-lg sm:text-xl text-[#F7F4EB] leading-snug line-clamp-4">
                        &ldquo;{rev.quote}&rdquo;
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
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
                      <span className="text-[10px] font-semibold text-emerald-300 shrink-0">
                        {rev.amenity_tag}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Glowing Gold Scanner Line + Top Pill Badge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3 bottom-3 left-[45%] -translate-x-1/2 z-30 flex flex-col items-center"
            >
              <div className="rounded-full border border-[#F5C724]/70 bg-[#081116]/90 px-3 py-1 text-[10px] font-bold text-[#F5C724] shadow-[0_0_24px_rgba(245,199,36,0.55)] whitespace-nowrap mb-1">
                {googleRating.toFixed(1)} ★ Verified
              </div>
              <div className="w-[2.5px] flex-1 rounded-full bg-gradient-to-b from-[#F5C724] via-[#ffd644] to-[#F5C724]/20 shadow-[0_0_24px_rgba(245,199,36,0.85)]" />
            </div>

            {/* Gold Ember Particle Canvas */}
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
            />
          </div>
        )}
      </div>
    </section>
  );
}
