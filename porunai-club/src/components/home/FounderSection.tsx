"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FounderCmsData } from "@/types/homeCms";

function getInitials(name?: string): string {
  if (!name) return "SK";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function FounderSection({
  data,
  loading,
}: {
  data?: FounderCmsData;
  loading: boolean;
}) {
  if (loading || !data) {
    return (
      <section
        id="founder"
        className="py-20 sm:py-28 bg-[#060d0a] border-t border-white/10 px-4 sm:px-8"
      >
        <div className="mx-auto max-w-6xl h-[460px] rounded-2xl border border-[#F5C724]/25 bg-[#0b1b14]/50 animate-pulse" />
      </section>
    );
  }

  const founderName = data.founderName || "Selva Kumar";
  const founderRole = data.founderRole || "Founder & Managing Director";
  const founderQuote =
    data.founderQuote ||
    "Great spaces don't just host athletes—they shape the discipline, camaraderie, and pride of an entire city.";
  const displayTitle = data.aboutHeroTitle || "PORUNAI";

  return (
    <section
      id="founder"
      className="relative overflow-hidden bg-[#060d0a] text-[#F4F6F5] py-20 sm:py-28 px-4 sm:px-8 border-t border-[#F5C724]/15"
    >
      {/* Subtle Golden-Amber Atmospheric Smoke Mist */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_52%_55%_at_50%_58%,rgba(245,199,36,0.18),rgba(18,43,33,0.28)_50%,transparent_76%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-44 bg-gradient-to-t from-[#060d0a] via-[#060d0a]/75 to-transparent"
      />

      <div className="relative mx-auto max-w-6xl space-y-10">
        <div className="relative">
          {/* Metallic Gold Rectangular Hairline Frame */}
          <div className="relative border border-[#F5C724]/45 bg-[#081116]/35 px-6 sm:px-12 py-12 sm:py-16 min-h-[420px] sm:min-h-[490px] grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
            {/* Left inside frame: Founder Name & Role */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-4 space-y-2 text-center lg:text-left z-20"
            >
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold tracking-[0.14em] uppercase text-[#F5C724] leading-tight">
                {founderName}
              </h2>
              <p className="text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#B5C7BF]">
                {founderRole}
              </p>
            </motion.div>

            {/* Center: Admin-Uploaded Founder Portrait Rising Through Mist */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-4 relative flex items-center justify-center z-10"
            >
              {data.portraitUrl ? (
                <div className="relative w-64 sm:w-80 aspect-[3/4] -my-10 sm:-my-20 overflow-hidden rounded-2xl">
                  <img
                    src={data.portraitUrl}
                    alt={founderName}
                    className="h-full w-full object-cover object-top"
                  />
                  {/* Mist Fade at Portrait Base */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#060d0a] via-transparent to-transparent"
                  />
                </div>
              ) : (
                <div className="w-64 sm:w-72 aspect-[3/4] rounded-2xl border border-[#F5C724]/35 bg-gradient-to-b from-[#122B21]/70 to-[#060d0a] flex flex-col items-center justify-center p-6 text-center gap-2">
                  <span className="font-editorial text-5xl font-bold text-[#F5C724]">
                    {getInitials(founderName)}
                  </span>
                  <span className="text-[11px] text-[#B5C7BF]">
                    Upload Founder Portrait in Super Admin
                  </span>
                </div>
              )}
            </motion.div>

            {/* Right inside frame: Quote Mark + Editorial Quote */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-4 text-center lg:text-right space-y-2 z-20"
            >
              <div
                aria-hidden="true"
                className="font-editorial text-5xl leading-none text-[#F5C724]/75"
              >
                &rdquo;
              </div>
              <blockquote className="font-editorial italic text-lg sm:text-xl text-[#F7F4EB]/95 leading-relaxed">
                {founderQuote}
              </blockquote>
            </motion.div>
          </div>

          {/* Bottom Center Overlapping Display Wordmark */}
          <div className="-mt-7 sm:-mt-9 relative z-30 text-center">
            <span className="inline-block bg-[#060d0a]/95 px-6 py-1 font-editorial text-2xl sm:text-4xl font-semibold tracking-[0.28em] uppercase text-[#F5C724]">
              {displayTitle}
            </span>
          </div>
        </div>

        {/* Concise Action Row Below */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href={data.aboutCtaHref || "/about"}
            className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-7 py-3 text-xs font-bold text-[#081116] shadow-lg transition"
          >
            <span>{data.aboutCtaLabel || "About Us"}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
