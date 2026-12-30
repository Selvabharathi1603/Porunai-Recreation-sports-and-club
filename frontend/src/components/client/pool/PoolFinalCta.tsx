"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export default function PoolFinalCta({
  heading = "Ready to Start Swimming?",
  desc = "Choose a swimming slot or join a structured coaching programme.",
  primaryLabel = "Book a Swim Slot",
  primaryTarget = "#pool-booking",
  secondaryLabel = "Explore Coaching",
  secondaryTarget = "#pool-academy",
}: {
  heading?: string;
  desc?: string;
  primaryLabel?: string;
  primaryTarget?: string;
  secondaryLabel?: string;
  secondaryTarget?: string;
} = {}) {
  const secRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".pool-final-cta-inner", {
          opacity: 0,
          y: 22,
          duration: 0.6,
          ease: "power3.out",
          scrollTrigger: { trigger: sec, start: "top 80%", once: true },
        });
      });
    }, secRef);
    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  return (
    <section
      ref={secRef}
      className="relative py-20 md:py-28 bg-[var(--porumai-green)] overflow-hidden"
    >
      <div className="pool-final-cta-inner max-w-[1440px] mx-auto px-5 md:px-[6vw] text-center space-y-6">
        <h2
          style={{
            fontFamily: "'Manrope', sans-serif",
            fontSize: "clamp(2rem, 4vw, 3.5rem)",
          }}
          className="font-extrabold tracking-tight text-[var(--porumai-white)]"
        >
          {heading}
        </h2>
        <p className="text-base text-[var(--porumai-secondary)] max-w-xl mx-auto">
          {desc}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <a
            href={primaryTarget}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[var(--porumai-yellow)] hover:brightness-105 active:scale-[0.98] px-7 py-3.5 text-xs sm:text-sm font-extrabold text-[var(--porumai-green)] transition duration-150"
          >
            <span>{primaryLabel}</span>
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <a
            href={secondaryTarget}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-[var(--porumai-border)] bg-[var(--porumai-background)] hover:border-[var(--porumai-yellow)] hover:text-[var(--porumai-yellow)] active:scale-[0.98] px-7 py-3.5 text-xs sm:text-sm font-bold text-[var(--porumai-white)] transition duration-150"
          >
            <span>{secondaryLabel}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
