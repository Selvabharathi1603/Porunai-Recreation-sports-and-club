"use client";

import React, { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

type SportKey = "football" | "volleyball" | "cricket";

const EASE = [0.22, 1, 0.36, 1] as const;

const LAYER_STACK = [
  {
    num: "04",
    title: "60mm FIFA-Grade Artificial Turf & Silica Infill",
    spec: "UV-stabilized monofilament + silica sand & SBR performance infill",
    img: encodeURI("/images/layer 4 turf.webp"),
    baseOffset: -95,
  },
  {
    num: "03",
    title: "12mm Shock-Absorbing Underpad",
    spec: "Closed-cell elastic shock pad for knee & ankle impact protection",
    img: encodeURI("/images/layer 3 turf.webp"),
    baseOffset: -32,
  },
  {
    num: "02",
    title: "Geotextile & Leveling Layer",
    spec: "Laser-graded crushed aggregate & non-woven geotextile membrane",
    img: encodeURI("/images/layer 2 turf.webp"),
    baseOffset: 32,
  },
  {
    num: "01",
    title: "Drainage Base & Perforated Pipe",
    spec: "Monsoon-ready sub-base with 120mm/hr rapid storm-water runoff",
    img: encodeURI("/images/layer 1 turf.webp"),
    baseOffset: 95,
  },
];

const LAYER_ORDER = ["01", "02", "03", "04"];

const SPORTS: Record<
  SportKey,
  {
    label: string;
    surface: string;
    geometry: string;
    gear: string;
    ballImg: string;
    rulerLabel: string;
    arcPath: string;
  }
> = {
  football: {
    label: "FOOTBALL",
    surface: "60mm FIFA-Grade Monofilament Turf with shock-absorbing underpad",
    geometry: "38m × 22m floodlit arena · 9m–12m HDPE ball-stop netting",
    gear: "Turf studs (TF) or flat-sole indoor boots",
    ballImg: encodeURI("/images/football.webp"),
    rulerLabel: "38M × 22M ARENA · 450–600 LUX ANTI-GLARE LEDS",
    arcPath: "M 16 52 Q 180 4 344 52",
  },
  volleyball: {
    label: "VOLLEYBALL",
    surface: "Cushioned pro-grip turf surface with high-contrast boundaries",
    geometry: "18m × 9m regulation layout · 2.43m men's / 2.24m women's net",
    gear: "Non-marking court shoes with lateral ankle support",
    ballImg: encodeURI("/images/volley ball.webp"),
    rulerLabel: "18M × 9M LAYOUT · 2.43M NET ARC TRAJECTORY",
    arcPath: "M 16 52 Q 180 0 344 52",
  },
  cricket: {
    label: "CRICKET",
    surface: "True-bounce 22-yard turf strip with pace & spin consistency",
    geometry: "22-yard crease with 360° enclosed box-cricket HDPE netting",
    gear: "Rubber-soled trainers or turf shoes (no metal spikes)",
    ballImg: encodeURI("/images/cricket ball.webp"),
    rulerLabel: "22-YD CREASE · 450–600 LUX ANTI-GLARE LEDS",
    arcPath: "M 16 50 Q 110 8 185 52 T 344 22",
  },
};

export default function TurfArenaShowcase({
  onSelectSportForBooking,
}: {
  onSelectSportForBooking?: (sport: SportKey) => void;
}) {
  const containerRef = useRef<HTMLElement>(null);
  const manualOverrideRef = useRef<number>(0);
  const [activeLayerNum, setActiveLayerNum] = useState("01");
  const [activeSport, setActiveSport] = useState<SportKey>("cricket");

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.75", "end 0.85"],
  });

  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  // Scroll-by-scroll layer progression (01 -> 02 -> 03 -> 04)
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (Date.now() - manualOverrideRef.current < 1600) return;
    const idx =
      v < 0.25 ? 0 : v < 0.5 ? 1 : v < 0.75 ? 2 : 3;
    const nextNum = LAYER_ORDER[idx];
    setActiveLayerNum((prev) => (prev === nextNum ? prev : nextNum));
  });

  const selectLayerManually = (num: string) => {
    manualOverrideRef.current = Date.now();
    setActiveLayerNum(num);
  };

  const joinSpread = useTransform(smooth, [0, 0.55], [1, 0]);
  const layerScale = useTransform(smooth, [0, 0.55], [0.95, 1.05]);

  const offsetDistance = useTransform(smooth, [0.08, 0.95], ["0%", "100%"]);
  const ballParallaxY = useTransform(smooth, [0, 1], [14, -14]);
  const ballRotate = useTransform(smooth, [0, 1], [-18, 24]);

  const sport = SPORTS[activeSport];
  const activeLayerObj =
    LAYER_STACK.find((l) => l.num === activeLayerNum) || LAYER_STACK[3];

  const cycleLayer = (dir: -1 | 1) => {
    const idx = LAYER_ORDER.indexOf(activeLayerNum);
    const next = (idx + dir + LAYER_ORDER.length) % LAYER_ORDER.length;
    selectLayerManually(LAYER_ORDER[next]);
  };

  const handleBookSlot = () => {
    onSelectSportForBooking?.(activeSport);
    document
      .getElementById("book-slots")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      ref={containerRef}
      id="about-turf"
      className="relative min-h-[175vh] border-y border-[#F5C724]/25 bg-gradient-to-b from-[#122B21] via-[#0c1e16] to-[#081116] text-[#F4F6F5]"
    >
      {/* Ambient Gold & Emerald Orbs behind pure crystal glass (no grid) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_28%_45%,rgba(245,199,36,0.22),transparent_65%),radial-gradient(ellipse_50%_45%_at_75%_55%,rgba(16,185,129,0.18),transparent_65%)]"
      />

      {/* Sticky Two-Column Stage */}
      <div className="lg:sticky lg:top-20 mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
        {/* Top Royal Serif Header */}
        <div className="mb-6 border-b border-[#F5C724]/25 pb-4">
          <h2
            style={{
              fontFamily: "'Sora', 'Cinzel Decorative', Georgia, serif",
            }}
            className="text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-[0.06em] text-[#F5C724]"
          >
            FOUR-LAYER ENGINEERING &amp; ARENA GEOMETRY
          </h2>
        </div>

        {/* Side-by-Side Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: Huge Open-Stage 4-Layer Cutaway + 01 02 03 04 + Crystal Spec Card */}
          <div className="lg:col-span-6 space-y-4">
            {/* Open-Stage Huge 4-Layer Cutaway (No Box, No Squished Height) */}
            <div className="relative h-[400px] sm:h-[460px] flex items-center justify-center overflow-visible">
              <button
                type="button"
                onClick={() => cycleLayer(-1)}
                aria-label="Previous layer"
                className="absolute left-0 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-[#F5C724]/35 bg-white/[0.06] backdrop-blur-xl text-[#F5C724] hover:bg-[#F5C724] hover:text-[#081116] transition cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {LAYER_STACK.map((layer, idx) => {
                const isSelected = layer.num === activeLayerNum;
                // eslint-disable-next-line react-hooks/rules-of-hooks
                const y = useTransform(joinSpread, (s) => layer.baseOffset * s);
                return (
                  <motion.button
                    key={layer.num}
                    type="button"
                    onClick={() => selectLayerManually(layer.num)}
                    onMouseEnter={() => selectLayerManually(layer.num)}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.99 }}
                    style={{
                      y,
                      scale: layerScale,
                      zIndex: 10 - idx + (isSelected ? 20 : 0),
                    }}
                    className={`absolute w-[440px] sm:w-[540px] lg:w-[600px] max-w-[92vw] transition-opacity cursor-pointer focus:outline-none ${
                      isSelected
                        ? "opacity-100 drop-shadow-[0_28px_48px_rgba(245,199,36,0.45)]"
                        : "opacity-90 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={layer.img}
                      alt={layer.title}
                      className="w-full h-auto object-contain"
                    />
                  </motion.button>
                );
              })}

              <button
                type="button"
                onClick={() => cycleLayer(1)}
                aria-label="Next layer"
                className="absolute right-0 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-[#F5C724]/35 bg-white/[0.06] backdrop-blur-xl text-[#F5C724] hover:bg-[#F5C724] hover:text-[#081116] transition cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              {/* Floating Crystal Glass Callout Card Anchored to Bottom-Right of Cutaway */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeLayerObj.num}
                  initial={{ opacity: 0, scale: 0.94, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 6 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="absolute bottom-2 right-0 sm:right-2 z-40 w-[250px] sm:w-[275px] rounded-2xl border border-[#F5C724]/55 bg-gradient-to-br from-white/[0.14] via-[#122B21]/35 to-white/[0.04] backdrop-blur-2xl backdrop-saturate-150 p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.35)]"
                >
                  {/* Gold Diagonal Pointer Line + Glowing Dot */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-7 -left-8 flex items-center"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F5C724] shadow-[0_0_12px_#F5C724]" />
                    <span className="h-px w-10 origin-left rotate-[35deg] bg-gradient-to-r from-[#F5C724] to-[#F5C724]/40" />
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="text-3xl font-black leading-none text-[#F5C724]">
                      {activeLayerObj.num}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug text-[#F4F6F5]">
                        {activeLayerObj.title}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 border-t border-[#F5C724]/30 pt-2">
                    <svg
                      viewBox="0 0 220 34"
                      className="w-full h-8 overflow-visible"
                      aria-hidden="true"
                    >
                      <motion.polyline
                        key={activeLayerObj.num}
                        points="4,24 38,10 68,20 100,26 132,12 164,24 196,14 216,18"
                        fill="none"
                        stroke="#F5C724"
                        strokeWidth="1.4"
                        strokeOpacity="0.85"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.65, ease: EASE }}
                      />
                      {[
                        [38, 10],
                        [100, 26],
                        [132, 12],
                        [196, 14],
                      ].map(([cx, cy], i) => (
                        <circle
                          key={i}
                          cx={cx}
                          cy={cy}
                          r="2.2"
                          fill="#F5C724"
                        />
                      ))}
                    </svg>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* 4 Horizontal Numbered Pills: 01 02 03 04 */}
            <div className="grid grid-cols-4 gap-3">
              {LAYER_ORDER.map((num) => {
                const active = num === activeLayerNum;
                return (
                  <motion.button
                    key={num}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => selectLayerManually(num)}
                    className={`rounded-2xl border py-2.5 text-center text-sm font-extrabold transition cursor-pointer backdrop-blur-2xl ${
                      active
                        ? "border-[#F5C724] bg-white/[0.12] text-[#F5C724] shadow-[0_0_24px_rgba(245,199,36,0.24)]"
                        : "border-white/15 bg-white/[0.04] text-[#B5C7BF] hover:border-[#F5C724]/45 hover:text-[#F4F6F5]"
                    }`}
                  >
                    {num}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* RIGHT COLUMN: Sport Tabs + Floating Ball + Crystal Spec Card + Trajectory Ruler */}
          <div className="lg:col-span-6 space-y-6">
            {/* Top-Right Sport Pill Tabs */}
            <div className="flex justify-end">
              <div className="inline-flex rounded-full border border-white/20 bg-white/[0.05] backdrop-blur-2xl p-1">
                {(["football", "volleyball", "cricket"] as const).map((key) => {
                  const active = key === activeSport;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveSport(key)}
                      className={`rounded-full px-4 py-1.5 text-xs font-extrabold tracking-wider transition cursor-pointer ${
                        active
                          ? "bg-gradient-to-r from-[#F5C724] to-[#d4a10b] text-[#081116] shadow-md"
                          : "text-[#B5C7BF] hover:text-[#F4F6F5]"
                      }`}
                    >
                      {SPORTS[key].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Middle Split: Floating Ball (Left) + Crystal Glass Spec Card (Right) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-5 flex items-center justify-center py-2">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeSport}
                    src={sport.ballImg}
                    alt={`${sport.label} Ball`}
                    style={{ y: ballParallaxY, rotate: ballRotate }}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className="h-44 w-44 sm:h-52 sm:w-52 object-contain drop-shadow-[0_26px_36px_rgba(0,0,0,0.9)]"
                  />
                </AnimatePresence>
              </div>

              <div className="sm:col-span-7 rounded-3xl border border-white/20 bg-gradient-to-br from-white/[0.12] via-[#122B21]/25 to-white/[0.03] backdrop-blur-2xl backdrop-saturate-150 p-5 space-y-3 shadow-[0_24px_60px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.28),inset_0_-1px_1px_rgba(245,199,36,0.18)]">
                <div className="space-y-2.5 text-xs text-[#B5C7BF]">
                  <div>
                    <strong className="text-[#F5C724]">Surface:</strong>{" "}
                    <span className="text-[#F4F6F5]">{sport.surface}</span>
                  </div>
                  <div>
                    <strong className="text-[#F5C724]">Geometry:</strong>{" "}
                    <span className="text-[#F4F6F5]">{sport.geometry}</span>
                  </div>
                  <div>
                    <strong className="text-[#F5C724]">Gear Tip:</strong>{" "}
                    <span className="text-[#F4F6F5]">{sport.gear}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleBookSlot}
                  className="w-full rounded-xl bg-gradient-to-r from-[#F5C724] to-[#d4a10b] hover:brightness-105 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#081116] shadow-lg transition cursor-pointer"
                >
                  BOOK {sport.label} SLOT
                </button>
              </div>
            </div>

            {/* Bottom Trajectory Arc + Tick Ruler */}
            <div className="pt-2 flex flex-col items-center space-y-2">
              <div className="relative w-[360px] max-w-full h-16 overflow-visible">
                <svg
                  viewBox="0 0 360 64"
                  className="w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <motion.path
                    key={activeSport}
                    d={sport.arcPath}
                    fill="none"
                    stroke="#F5C724"
                    strokeWidth="2"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, ease: EASE }}
                  />
                </svg>
                <motion.img
                  src={sport.ballImg}
                  alt=""
                  style={{
                    offsetPath: `path('${sport.arcPath}')`,
                    offsetDistance,
                    offsetRotate: "0deg",
                    rotate: ballRotate,
                  }}
                  className="pointer-events-none absolute top-0 left-0 h-7 w-7 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                />
              </div>

              <div className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#F5C724] text-center">
                {sport.rulerLabel}
              </div>

              {/* Fine Tick-Mark Ruler */}
              <div className="w-full flex justify-between px-2 opacity-45">
                {Array.from({ length: 36 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-px bg-[#F5C724] ${
                      i % 5 === 0 ? "h-2.5" : "h-1.5"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
