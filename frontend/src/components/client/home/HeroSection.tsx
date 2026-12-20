"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { HeroCmsData } from "@/types/homeCms";

export default function HeroSection({
  data,
  loading,
}: {
  data?: HeroCmsData;
  loading: boolean;
}) {
  if (loading || !data) {
    return (
      <section className="relative min-h-[92vh] w-full bg-[#122B21] flex items-center justify-center py-28 px-4 sm:px-8">
        <div className="mx-auto max-w-4xl w-full flex flex-col items-center space-y-6 animate-pulse">
          <div className="h-14 w-3/4 rounded-2xl bg-white/10" />
          <div className="h-14 w-2/3 rounded-2xl bg-[#F5C724]/25" />
          <div className="h-14 w-1/2 rounded-2xl bg-white/10" />
          <div className="flex gap-4 pt-2">
            <div className="h-12 w-40 rounded-full bg-[#F5C724]/30" />
            <div className="h-12 w-40 rounded-full bg-white/10" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative min-h-[94vh] w-full overflow-hidden bg-[#122B21] flex items-center justify-center pt-28 pb-20 sm:pt-32 sm:pb-24">
      {/* Full-Bleed Goat Background Video */}
      {data.videoUrl && (
        <video
          key={data.videoUrl}
          autoPlay
          muted
          loop
          playsInline
          poster={data.posterUrl || undefined}
          className="absolute inset-0 h-full w-full object-cover opacity-100"
        >
          <source src={data.videoUrl} />
        </video>
      )}

      {/* Subtle Dark Forest Vignette for Center Text Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b1b14]/45 via-[#0b1b14]/35 to-[#122B21]/85"
      />

      <div className="relative z-10 mx-auto max-w-4xl w-full px-5 sm:px-8 flex flex-col items-center text-center space-y-8">
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="text-4xl sm:text-5xl lg:text-6xl xl:text-[66px] font-bold tracking-tight leading-[1.12] text-white space-y-1.5 drop-shadow-[0_6px_24px_rgba(0,0,0,0.72)]"
        >
          <span
            className="block text-white font-sans font-extrabold text-2xl sm:text-4xl xl:text-[42px]"
            style={{ fontFamily: "var(--font-tamil), sans-serif" }}
          >
            {data.headlineLine1 || "நம்ம நெல்லை, நம்ம கெத்து —"}
          </span>
          <span className="block font-editorial italic font-semibold text-[#F5C724]">
            {data.headlineLine2 || "Next-Gen Sports &"}
          </span>
          <span className="block font-editorial font-semibold text-white">
            {data.headlineLine3 || "Lifestyle Arena"}
          </span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-center justify-center gap-4 pt-1"
        >
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <a
              href={data.bookNowHref || "#services"}
              className="inline-flex items-center justify-center rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-8 py-3.5 text-sm font-bold text-[#122B21] shadow-lg transition"
            >
              {data.bookNowLabel || "Book Now"}
            </a>
          </motion.div>

          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Link
              href={data.aboutHref || "/about"}
              className="inline-flex items-center gap-2 rounded-full border border-[#F5C724]/55 bg-[#122B21]/75 hover:bg-[#17362A] px-7 py-3.5 text-sm font-bold text-[#F7F4EB] backdrop-blur-md transition"
            >
              <span>{data.aboutLabel || "About Us"}</span>
              <ArrowRight className="h-4 w-4 text-[#F5C724]" />
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
