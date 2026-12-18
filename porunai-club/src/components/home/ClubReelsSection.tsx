"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play, CalendarCheck } from "lucide-react";

interface ReelClipItem {
  id: string;
  label: string;
  tag: string;
  image: string;
  video?: string;
}

const REEL_ITEMS: ReelClipItem[] = [
  {
    id: "reel-1",
    label: "FIFA Eco Turf",
    tag: "5s & 7s Night Match",
    image: "/images/TURF.jpg",
  },
  {
    id: "reel-2",
    label: "Saltwater Pool",
    tag: "36m Lap Lanes",
    image: "/images/swiiming pool.jpg",
  },
  {
    id: "reel-3",
    label: "Co-Working Pods",
    tag: "1Gbps Gigabit Fiber",
    image: "/images/co working space.jpg",
  },
  {
    id: "reel-4",
    label: "Mini Banquet",
    tag: "Private Gatherings",
    image: "/images/Banqurt hall.jpg",
  },
  {
    id: "reel-5",
    label: "Refuel Cafe",
    tag: "Protein & Espresso",
    image: "/images/cafe.jpg",
  },
  {
    id: "reel-6",
    label: "Floodlit Kickoff",
    tag: "Glare-Free LED",
    image: "/images/TURF.jpg",
  },
  {
    id: "reel-7",
    label: "Morning Swim",
    tag: "Zero-Chlorine Burn",
    image: "/images/swiiming pool.jpg",
  },
  {
    id: "reel-8",
    label: "Focus Suites",
    tag: "Acoustic & Backup",
    image: "/images/co working space.jpg",
  },
  {
    id: "reel-9",
    label: "Club Celebrations",
    tag: "180 Guest Hall",
    image: "/images/Banqurt hall.jpg",
  },
  {
    id: "reel-10",
    label: "Post-Game Fuel",
    tag: "Cold-Pressed Bowls",
    image: "/images/cafe.jpg",
  },
];

const CARD_COUNT = REEL_ITEMS.length;
const PITCH = 196;
const TRACK_LEN = CARD_COUNT * PITCH;

function buildRoundedQuadPath(
  w: number,
  yLeftTop: number,
  yLeftBot: number,
  yRightTop: number,
  yRightBot: number,
  r: number,
) {
  const rad = Math.min(r, w * 0.25, (yLeftBot - yLeftTop) * 0.25);
  const slopeTop = (yRightTop - yLeftTop) / Math.max(1, w);
  const slopeBot = (yRightBot - yLeftBot) / Math.max(1, w);

  const p0x = rad;
  const p0y = yLeftTop + slopeTop * rad;
  const p1x = w - rad;
  const p1y = yRightTop - slopeTop * rad;

  const p2x = w;
  const p2y = yRightTop + rad;
  const p3x = w;
  const p3y = yRightBot - rad;

  const p4x = w - rad;
  const p4y = yRightBot - slopeBot * rad;
  const p5x = rad;
  const p5y = yLeftBot + slopeBot * rad;

  const p6x = 0;
  const p6y = yLeftBot - rad;
  const p7x = 0;
  const p7y = yLeftTop + rad;

  return [
    `M ${p0x.toFixed(2)} ${p0y.toFixed(2)}`,
    `L ${p1x.toFixed(2)} ${p1y.toFixed(2)}`,
    `Q ${w.toFixed(2)} ${yRightTop.toFixed(2)} ${p2x.toFixed(2)} ${p2y.toFixed(2)}`,
    `L ${p3x.toFixed(2)} ${p3y.toFixed(2)}`,
    `Q ${w.toFixed(2)} ${yRightBot.toFixed(2)} ${p4x.toFixed(2)} ${p4y.toFixed(2)}`,
    `L ${p5x.toFixed(2)} ${p5y.toFixed(2)}`,
    `Q 0 ${yLeftBot.toFixed(2)} ${p6x.toFixed(2)} ${p6y.toFixed(2)}`,
    `L ${p7x.toFixed(2)} ${p7y.toFixed(2)}`,
    `Q 0 ${yLeftTop.toFixed(2)} ${p0x.toFixed(2)} ${p0y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

interface ClubReelsSectionProps {
  onOpenBooking?: (facilityLabel?: string) => void;
}

export default function ClubReelsSection({
  onOpenBooking,
}: ClubReelsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const badgeRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const sublineRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const noteTopRef = useRef<HTMLDivElement>(null);
  const noteBotRef = useRef<HTMLDivElement>(null);
  const strokeRefs = useRef<(SVGPathElement | null)[]>([]);

  const [isDragging, setIsDragging] = useState(false);

  const stateRef = useRef({
    offset: 0,
    velocity: 0,
    dragging: false,
    lastX: 0,
    lastTime: 0,
    hasEntered: false,
  });

  // Entrance Web Animations sequence when scrolled into view
  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) return;

    const runEntrance = () => {
      if (stateRef.current.hasEntered) return;
      stateRef.current.hasEntered = true;

      badgeRef.current?.animate(
        [
          { opacity: 0, transform: "translateY(14px) scale(0.94)" },
          { opacity: 1, transform: "translateY(0) scale(1)" },
        ],
        {
          duration: 520,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        },
      );

      line1Ref.current?.animate(
        [
          {
            opacity: 0,
            filter: "blur(14px)",
            transform: "translateY(26px)",
          },
          { opacity: 1, filter: "blur(0px)", transform: "translateY(0)" },
        ],
        {
          duration: 680,
          delay: 110,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        },
      );

      line2Ref.current?.animate(
        [
          {
            opacity: 0,
            filter: "blur(14px)",
            transform: "translateY(26px)",
          },
          { opacity: 1, filter: "blur(0px)", transform: "translateY(0)" },
        ],
        {
          duration: 680,
          delay: 220,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        },
      );

      sublineRef.current?.animate(
        [
          { opacity: 0, transform: "translateY(16px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: 600,
          delay: 340,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        },
      );

      trackRef.current?.animate(
        [
          { opacity: 0, transform: "translateY(34px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: 750,
          delay: 420,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        },
      );

      ctaRef.current?.animate(
        [
          { opacity: 0, transform: "scale(0.88)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        {
          duration: 540,
          delay: 560,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        },
      );

      [noteTopRef.current, noteBotRef.current].forEach((el) => {
        el?.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 500,
          delay: 680,
          fill: "both",
        });
      });

      strokeRefs.current.forEach((pathEl, idx) => {
        if (!pathEl) return;
        const len = pathEl.getTotalLength();
        pathEl.style.strokeDasharray = `${len}`;
        pathEl.style.strokeDashoffset = `${len}`;
        pathEl.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
          duration: 680,
          delay: 640 + idx * 90,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        });
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runEntrance();
          observer.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    observer.observe(sectionEl);

    return () => observer.disconnect();
  }, []);

  // Cylindrical curved-carousel time-driven animation + pointer drag/fling
  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const clockAnim = document.documentElement.animate(
      { opacity: [1, 1] },
      { duration: 1e9, iterations: Infinity },
    );

    let prevClockMs = Number(clockAnim.currentTime ?? 0);
    let rafId = 0;

    const updateCards = () => {
      const nowMs = Number(clockAnim.currentTime ?? performance.now());
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevClockMs) / 1000));
      prevClockMs = nowMs;

      const s = stateRef.current;
      const containerW = Math.max(320, trackEl.clientWidth);
      const isMobile = containerW <= 820;
      const unitScale = isMobile ? containerW / 640 : containerW / 1440;
      const halfSpan = (isMobile ? 320 : 706) * unitScale;
      const centerX = containerW * 0.5;
      const baseMidY = isMobile ? 128 : 190 * unitScale;

      if (!s.dragging) {
        if (Math.abs(s.velocity) > 0.5) {
          s.offset -= s.velocity * dt;
          s.velocity *= Math.pow(0.05, dt); // ~95% decay per second
        } else if (!prefersReduced) {
          s.velocity = 0;
          s.offset += 50 * unitScale * dt; // continuous right -> left drift
        }
      }

      const scaledPitch = PITCH * unitScale;
      const scaledTrack = CARD_COUNT * scaledPitch;
      s.offset = ((s.offset % scaledTrack) + scaledTrack) % scaledTrack;

      for (let i = 0; i < CARD_COUNT; i++) {
        const cardEl = cardElsRef.current[i];
        if (!cardEl) continue;

        let t = i * scaledPitch - s.offset;
        while (t < -scaledTrack * 0.5) t += scaledTrack;
        while (t > scaledTrack * 0.5) t -= scaledTrack;

        // Cylindrical outward push near edges to preserve ~26u gap
        const tNorm = t / Math.max(1, halfSpan);
        const pushedX = centerX + t * (1 + 0.083 * tNorm * tNorm);
        const d = Math.abs(pushedX - centerX) / Math.max(1, halfSpan);

        const cardW = (170 + 48 * d * d) * unitScale;
        const leftEdgeX = pushedX - cardW * 0.5;
        const rightEdgeX = pushedX + cardW * 0.5;

        const qLeft = Math.abs(leftEdgeX - centerX) / Math.max(1, halfSpan);
        const qRight = Math.abs(rightEdgeX - centerX) / Math.max(1, halfSpan);

        const hLeft = (280 + 92 * Math.pow(qLeft, 2.6)) * unitScale;
        const hRight = (280 + 92 * Math.pow(qRight, 2.6)) * unitScale;
        const maxH = Math.max(hLeft, hRight);

        const midY = baseMidY - 12 * d * d * unitScale;
        const boxTop = midY - maxH * 0.5;

        const yLeftTop = midY - hLeft * 0.5 - boxTop;
        const yLeftBot = midY + hLeft * 0.5 - boxTop;
        const yRightTop = midY - hRight * 0.5 - boxTop;
        const yRightBot = midY + hRight * 0.5 - boxTop;

        const pathStr = buildRoundedQuadPath(
          cardW,
          yLeftTop,
          yLeftBot,
          yRightTop,
          yRightBot,
          15 * unitScale,
        );

        cardEl.style.width = `${cardW.toFixed(2)}px`;
        cardEl.style.height = `${maxH.toFixed(2)}px`;
        cardEl.style.transform = `translate3d(${leftEdgeX.toFixed(2)}px, ${boxTop.toFixed(2)}px, 0)`;
        cardEl.style.clipPath = `path('${pathStr}')`;
        cardEl.style.zIndex = `${Math.round(50 - d * 20)}`;
      }

      rafId = window.requestAnimationFrame(updateCards);
    };

    rafId = window.requestAnimationFrame(updateCards);

    return () => {
      window.cancelAnimationFrame(rafId);
      clockAnim.cancel();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastTime = performance.now();
    stateRef.current.velocity = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stateRef.current.dragging) return;
    const now = performance.now();
    const dx = e.clientX - stateRef.current.lastX;
    const dt = Math.max(0.004, (now - stateRef.current.lastTime) / 1000);
    stateRef.current.offset -= dx;
    stateRef.current.velocity = dx / dt;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastTime = now;
  };

  const handlePointerUp = () => {
    stateRef.current.dragging = false;
    setIsDragging(false);
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Porunai Club Live Moments & Snackable Reels"
      className="relative w-full overflow-hidden bg-[#122B21] text-[#F4F6F5] py-16 sm:py-24 border-t border-[#F5C724]/15 select-none"
    >
      {/* Subtle forest-gold studio radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_18%,rgba(245,199,36,0.10),transparent_70%)]"
      />

      {/* Centered Header Block */}
      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
        <div
          ref={badgeRef}
          className="inline-flex items-center justify-center rounded-full bg-[#17362a] border border-[#F5C724]/35 px-4 py-1.5 text-xs sm:text-sm font-medium text-[#F5C724] shadow-sm"
        >
          Trusted by 12,000+ Tirunelveli athletes &amp; creators
        </div>

        <h2
          style={{ fontFamily: "var(--font-inter-tight), sans-serif" }}
          className="mt-5 text-[38px] sm:text-6xl md:text-[74px] font-bold leading-[1.03] tracking-[-0.035em] text-[#F4F6F5]"
        >
          <span ref={line1Ref} className="block">
            Experience Porunai
          </span>
          <span
            ref={line2Ref}
            className="block tracking-[-0.022em] text-[#F5C724]"
          >
            in Snackable Reels
          </span>
        </h2>

        <p
          ref={sublineRef}
          className="mx-auto mt-5 max-w-xl text-sm sm:text-lg leading-relaxed text-[#b5c7bf]"
        >
          Step inside our riverfront campus through real match highlights,
          saltwater lap sessions, gigabit focus pods, and post-game recovery
          bowls—captured daily by our club crew.
        </p>

        {/* Hand-drawn "//" doodle on left */}
        <svg
          aria-hidden="true"
          viewBox="0 0 60 54"
          className="hidden lg:block pointer-events-none absolute left-6 top-36 w-12 h-12 text-[#F5C724]"
          fill="none"
        >
          <path
            ref={(el) => {
              strokeRefs.current[0] = el;
            }}
            d="M18 44 L29 10 M33 44 L44 10"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Hand-drawn "Live clips / daily" note + curving arrow on right */}
        <div
          ref={noteTopRef}
          aria-hidden="true"
          className="hidden lg:flex flex-col items-center pointer-events-none absolute -right-10 top-24 rotate-[16deg] text-[#F5C724]"
        >
          <span
            style={{ fontFamily: "var(--font-caveat), cursive" }}
            className="text-2xl font-semibold leading-tight"
          >
            Live clips
            <br />
            every day
          </span>
          <svg
            viewBox="0 0 84 120"
            className="mt-1 w-16 h-24 overflow-visible"
            fill="none"
          >
            <path
              ref={(el) => {
                strokeRefs.current[1] = el;
              }}
              d="M36 4 C58 36, 54 78, 26 112 M18 98 L25 113 L41 107"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Cylindrical Curved Draggable Card Carousel */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative mt-6 sm:mt-8 h-[250px] sm:h-[380px] w-full overflow-hidden touch-pan-y ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {REEL_ITEMS.map((item, idx) => (
          <div
            key={item.id}
            ref={(el) => {
              cardElsRef.current[idx] = el;
            }}
            className="absolute top-0 left-0 will-change-transform bg-[#17362a] overflow-hidden group"
          >
            <img
              src={encodeURI(item.image)}
              alt={item.label}
              draggable={false}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1c15]/85 via-transparent to-transparent" />

            {/* Bottom-left frosted round play badge + label */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F4F6F5]/20 backdrop-blur-md border border-white/25 text-[#F4F6F5]">
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] sm:text-xs font-bold text-[#F4F6F5]">
                  {item.label}
                </p>
                <p className="truncate text-[10px] text-[#F5C724]">
                  {item.tag}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom CTA Pill with Dashed Ring & Hand-drawn "Zero fees" Note */}
      <div className="relative z-10 mt-6 sm:mt-8 flex items-center justify-center px-4">
        <div className="relative inline-flex items-center justify-center">
          {/* Handwritten "Zero fees" note + small arrow */}
          <div
            ref={noteBotRef}
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 sm:-left-28 top-3 -rotate-[24deg] flex items-center gap-1 text-[#F5C724]"
          >
            <span
              style={{ fontFamily: "var(--font-caveat), cursive" }}
              className="text-xl sm:text-2xl font-semibold whitespace-nowrap"
            >
              Zero fees
            </span>
            <svg viewBox="0 0 42 26" className="w-8 h-5" fill="none">
              <path
                ref={(el) => {
                  strokeRefs.current[2] = el;
                }}
                d="M2 16 C14 8, 26 8, 38 14 M30 7 L39 14 L29 20"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div
            ref={ctaRef}
            className="rounded-full border border-dashed border-[#F5C724]/55 p-1.5"
          >
            <button
              type="button"
              onClick={() => onOpenBooking?.("FIFA Turf")}
              className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-6 py-3 text-sm font-bold text-[#122B21] shadow-[0_10px_28px_rgba(245,199,36,0.28)] transition active:scale-95 cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4" />
              <span>Book a Session</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
