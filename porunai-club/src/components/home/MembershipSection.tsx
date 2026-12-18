"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Crown } from "lucide-react";
import { MembershipCmsData, MembershipTierItem } from "@/types/homeCms";
import { useToast } from "@/components/ui/ToastContext";

const TONE_STYLES: Record<
  MembershipTierItem["tone"],
  {
    spiralClass: string;
    rimGradient: string;
    shieldGradient: string;
    buttonGradient: string;
    buttonText: string;
    glowShadow: string;
    glintColor: string;
    holoTint: string;
  }
> = {
  silver: {
    spiralClass: "lg:translate-y-7 lg:-rotate-3",
    rimGradient:
      "linear-gradient(145deg, #ffffff 0%, #94a3b8 38%, #e2e8f0 68%, #475569 100%)",
    shieldGradient:
      "linear-gradient(180deg, #ffffff 0%, #e2e8f0 48%, #cbd5e1 80%, #94a3b8 100%)",
    buttonGradient:
      "linear-gradient(180deg, #ffffff 0%, #cbd5e1 55%, #94a3b8 100%)",
    buttonText: "text-[#0f172a]",
    glowShadow: "shadow-[0_14px_34px_-10px_rgba(226,232,240,0.25)]",
    glintColor: "#ffffff",
    holoTint: "226, 232, 240",
  },
  gold: {
    spiralClass: "lg:-translate-y-3 lg:-rotate-1 z-20",
    rimGradient:
      "linear-gradient(145deg, #fff8c9 0%, #F5C724 35%, #ffe680 65%, #9a6d04 100%)",
    shieldGradient:
      "linear-gradient(180deg, #fffbe0 0%, #F5C724 52%, #e0af10 82%, #a67805 100%)",
    buttonGradient:
      "linear-gradient(180deg, #fff5b8 0%, #F5C724 55%, #c79408 100%)",
    buttonText: "text-[#122B21]",
    glowShadow:
      "shadow-[0_24px_52px_-10px_rgba(245,199,36,0.5),0_0_30px_rgba(245,199,36,0.26)]",
    glintColor: "#fff8c9",
    holoTint: "245, 199, 36",
  },
  emerald: {
    spiralClass: "lg:-translate-y-3 lg:rotate-1 z-20",
    rimGradient:
      "linear-gradient(145deg, #d1fae5 0%, #34d399 38%, #a7f3d0 68%, #065f46 100%)",
    shieldGradient:
      "linear-gradient(180deg, #ecfdf5 0%, #6ee7b7 48%, #34d399 80%, #059669 100%)",
    buttonGradient:
      "linear-gradient(180deg, #d1fae5 0%, #34d399 55%, #059669 100%)",
    buttonText: "text-[#082018]",
    glowShadow: "shadow-[0_14px_34px_-10px_rgba(52,211,153,0.26)]",
    glintColor: "#d1fae5",
    holoTint: "110, 231, 183",
  },
  amber: {
    spiralClass: "lg:translate-y-7 lg:rotate-3",
    rimGradient:
      "linear-gradient(145deg, #fef3c7 0%, #d97706 40%, #fde68a 70%, #78350f 100%)",
    shieldGradient:
      "linear-gradient(180deg, #fef3c7 0%, #fbbf24 50%, #d97706 82%, #92400e 100%)",
    buttonGradient:
      "linear-gradient(180deg, #fef3c7 0%, #f59e0b 55%, #b45309 100%)",
    buttonText: "text-[#122B21]",
    glowShadow: "shadow-[0_14px_34px_-10px_rgba(245,158,11,0.26)]",
    glintColor: "#fef3c7",
    holoTint: "253, 230, 138",
  },
};

function CornerStarGlint({
  color,
  className,
}: {
  color: string;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className={`pointer-events-none absolute z-30 h-6 w-6 transition-all duration-500 group-hover:scale-125 group-hover:rotate-90 ${className}`}
    >
      <path
        d="M20 0 L22.2 17.8 L40 20 L22.2 22.2 L20 40 L17.8 22.2 L0 20 L17.8 17.8 Z"
        fill={color}
      />
      <circle cx="20" cy="20" r="3.5" fill="#ffffff" />
    </svg>
  );
}

function MetallicTierCard({ tier }: { tier: MembershipTierItem }) {
  const { showToast } = useToast();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50 });
  const [hovered, setHovered] = useState(false);

  const style = TONE_STYLES[tier.tone] || TONE_STYLES.gold;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    setTilt({
      rx: (0.5 - py) * 12,
      ry: (px - 0.5) * 14,
      mx: px * 100,
      my: py * 100,
    });
  };

  const handlePointerLeave = () => {
    setHovered(false);
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50 });
  };

  return (
    <div
      ref={wrapRef}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={handlePointerLeave}
      onPointerMove={handlePointerMove}
      style={{ perspective: "1000px" }}
      className={`group relative w-full snap-center transition-transform duration-300 ${style.spiralClass}`}
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${
            hovered ? 1.025 : tier.featured ? 1.02 : 1
          })`,
          transformStyle: "preserve-3d",
        }}
        className="relative h-full transition-transform duration-200 ease-out"
      >
        <CornerStarGlint
          color={style.glintColor}
          className="-top-2.5 -right-2.5 opacity-90"
        />
        {tier.featured && (
          <CornerStarGlint
            color={style.glintColor}
            className="top-14 -left-3 opacity-85"
          />
        )}

        <div
          style={{
            background: style.rimGradient,
            boxShadow: hovered
              ? `0 22px 46px -8px rgba(0, 0, 0, 0.85), 0 0 28px rgba(${style.holoTint}, 0.42)`
              : undefined,
          }}
          className={`relative h-full rounded-[22px] p-[2px] transition-shadow duration-300 ${style.glowShadow}`}
        >
          <div className="relative h-full rounded-[20px] bg-[#0d2018] flex flex-col justify-between overflow-hidden">
            <div
              aria-hidden="true"
              style={{
                opacity: hovered ? 1 : 0,
                background: `radial-gradient(280px circle at ${tilt.mx}% ${tilt.my}%, rgba(255, 255, 255, 0.24), rgba(${style.holoTint}, 0.14) 45%, transparent 75%)`,
              }}
              className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300 mix-blend-screen"
            />

            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-y-10 -left-1/2 w-1/2 rotate-12 bg-gradient-to-r from-transparent via-white/30 to-transparent z-20 transition-transform duration-700 ease-out ${
                hovered ? "translate-x-[340%]" : "translate-x-0"
              }`}
            />

            <div>
              <div className="relative drop-shadow-[0_8px_14px_rgba(0,0,0,0.5)]">
                <div
                  style={{
                    background: style.shieldGradient,
                    clipPath: "polygon(0 0, 100% 0, 100% 76%, 50% 100%, 0 76%)",
                  }}
                  className="relative px-3 pt-3.5 pb-6 text-center text-[#122B21]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/65 to-transparent"
                  />

                  <span className="relative inline-flex items-center justify-center gap-1 text-[10px] sm:text-[9px] font-black uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#122B21]/85">
                    {tier.featured && <Crown className="h-3 w-3 sm:h-2.5 sm:w-2.5" />}
                    {tier.tierLabel}
                  </span>

                  <h3 className="relative mt-0.5 text-[18px] sm:text-[17px] font-black tracking-tight uppercase text-[#122B21]">
                    {tier.title}
                  </h3>

                  <div className="relative mt-0.5 flex items-baseline justify-center gap-0.5">
                    <span className="text-2xl font-black tracking-tight text-[#122B21] tabular-nums">
                      {tier.price}
                    </span>
                    <span className="text-[11px] sm:text-[10px] font-bold text-[#122B21]/80">
                      {tier.period}
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-2.5 px-3 text-center text-xs sm:text-[11px] font-medium text-[#c2d4cc]">
                {tier.subtitle}
              </p>

              <div className="my-2.5 mx-3.5 h-px bg-white/15" />

              <ul className="px-3.5 space-y-2 sm:space-y-1.5">
                {(tier.perks || []).map((perk, idx) => (
                  <li
                    key={`${tier.id}-perk-${idx}`}
                    className="flex items-start justify-between gap-2 text-xs sm:text-[11.5px] leading-[1.45] sm:leading-[1.35] text-[#F4F6F5]"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="text-xs sm:text-[11.5px] font-black text-[#F5C724] tabular-nums leading-none mt-0.5 shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-[#F4F6F5]">{perk}</span>
                    </div>
                    <Check className="h-3.5 w-3.5 text-[#F5C724] shrink-0 mt-0.5 stroke-[2.6]" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="px-4 pt-4 pb-4 flex justify-center relative z-30">
              <Link
                href={tier.ctaHref || "/membership"}
                onClick={() => showToast(`Selected ${tier.title}`, "success")}
                style={{ background: style.buttonGradient }}
                className={`relative w-4/5 rounded-full py-2 px-4 text-xs sm:text-[11px] font-black uppercase tracking-wider ${style.buttonText} shadow-[0_6px_16px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.85)] hover:brightness-105 active:scale-95 transition-all cursor-pointer inline-flex items-center justify-center gap-1`}
              >
                <span>{tier.ctaLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MembershipSection({
  data,
  loading,
}: {
  data?: MembershipCmsData;
  loading: boolean;
}) {
  const tiers = data?.tiers || [];

  return (
    <section
      id="membership"
      aria-label="Porunai Sports & Recreation Club Memberships"
      className="relative w-full bg-[#122B21] text-[#F4F6F5] py-20 sm:py-28 border-t border-[#F5C724]/15 overflow-hidden"
    >
      {/* Optional Admin-Uploaded Background Image */}
      {data?.backgroundImageUrl && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <img
            src={data.backgroundImageUrl}
            alt=""
            className="h-full w-full object-cover object-center opacity-100"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#122B21]/75 via-transparent to-[#122B21]/80" />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Section Header (Zero Eyebrow) */}
        <div className="text-center max-w-2xl mx-auto px-4 sm:px-6 mb-10 sm:mb-14 space-y-2.5">
          <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#F4F6F5]">
            {data?.heading || "Choose Your Porunai Pass"}
          </h2>
          {data?.subheading && (
            <p className="text-xs sm:text-sm text-[#d4e0da]">{data.subheading}</p>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-6 sm:px-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-96 rounded-[22px] border border-[#F5C724]/20 bg-[#0d2018]/80 animate-pulse"
              />
            ))}
          </div>
        ) : tiers.length === 0 ? (
          <div className="mx-6 sm:mx-8 rounded-3xl border border-white/15 bg-[#081116]/75 p-10 text-center text-sm text-[#B5C7BF]">
            No membership tiers configured in Super Admin yet.
          </div>
        ) : (
          <div className="w-full overflow-x-auto lg:overflow-visible px-6 sm:px-8 pt-6 pb-12 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="grid grid-cols-4 gap-4 items-stretch min-w-[1000px] lg:min-w-0">
              {tiers.map((tier) => (
                <MetallicTierCard key={tier.id} tier={tier} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
