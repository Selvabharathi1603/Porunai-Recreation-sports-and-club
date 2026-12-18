"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import { FounderCmsData } from "@/types/homeCms";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function AboutPage() {
  const [founder, setFounder] = useState<FounderCmsData | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/cms/global`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.sections?.founder_section) {
          setFounder(data.sections.founder_section as FounderCmsData);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-20 space-y-12">
      <div className="space-y-4">
        <h1 className="font-editorial text-4xl sm:text-6xl font-semibold tracking-tight text-white">
          About <span className="italic text-[#F5C724]">Porunai Sports &amp; Recreation Club</span>
        </h1>
        <p className="text-sm sm:text-base text-[#B5C7BF] max-w-3xl leading-relaxed">
          {founder?.bio ||
            "Located along the Porunai Riverfront in Tirunelveli, Porunai Club brings together FIFA-grade floodlit turf, a 25m saltwater 6-lane swimming pool, 1 Gbps executive co-working pods, a 250-guest banquet hall, and an artisan refuel cafe on one campus."}
        </p>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5C724]">
          <MapPin className="h-4 w-4" />
          <span>{founder?.locationText || "Porunai Riverfront, Tirunelveli, Tamil Nadu"}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div id="safety" className="rounded-3xl border border-[#F5C724]/25 bg-[#081116]/90 p-6 space-y-2.5">
          <ShieldCheck className="h-5 w-5 text-[#F5C724]" />
          <h2 className="text-base font-bold text-white">
            {founder?.safetyTitle || "Club Etiquette & Safety"}
          </h2>
          <p className="text-xs text-[#B5C7BF] leading-relaxed">
            {founder?.safetyDesc ||
              "Certified lifeguards on deck during all pool hours, non-marking turf footwear, and live digital water quality monitoring."}
          </p>
        </div>

        <div id="refunds" className="rounded-3xl border border-[#F5C724]/25 bg-[#081116]/90 p-6 space-y-2.5">
          <h2 className="text-base font-bold text-white">
            {founder?.refundTitle || "Cancellation & Refund"}
          </h2>
          <p className="text-xs text-[#B5C7BF] leading-relaxed">
            {founder?.refundDesc ||
              "Reschedule or cancel eligible turf and pool slots up to 4 hours prior to kickoff from your My Bookings passbook."}
          </p>
        </div>

        <div id="privacy" className="rounded-3xl border border-[#F5C724]/25 bg-[#081116]/90 p-6 space-y-2.5">
          <h2 className="text-base font-bold text-white">
            {founder?.privacyTitle || "Privacy Policy"}
          </h2>
          <p className="text-xs text-[#B5C7BF] leading-relaxed">
            {founder?.privacyDesc ||
              "Mobile OTP authentication and One-Time QR passes are encrypted and used strictly for club check-ins and booking notifications."}
          </p>
        </div>
      </div>

      <div>
        <Link
          href="/turf#book-slots"
          className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-7 py-3.5 text-xs font-bold text-[#081116] transition"
        >
          <span>Explore Facilities &amp; Book</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
