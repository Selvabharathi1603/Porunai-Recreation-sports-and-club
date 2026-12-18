"use client";

import React, { useState } from "react";
import { ArrowDownRight, CheckCircle2, Coffee, UtensilsCrossed } from "lucide-react";
import SplitBookingPanel, {
  BookingOption,
  BookingSlot,
} from "@/components/booking/SplitBookingPanel";

export interface CafeHeroData {
  eyebrow: string;
  tamilTag: string;
  title: string;
  subtitle: string;
}

export interface CafeOverviewData {
  heading: string;
  subheading: string;
}

const CAFE_OPTIONS: BookingOption[] = [
  {
    id: "solo-pair",
    title: "Solo / Pair Table",
    subtitle: "Quiet window or lounge table with artisan coffee & protein bowls.",
    price: 299,
    priceUnit: "cover / redeemable",
  },
  {
    id: "team-booth",
    title: "Team Booth (6–8 Guests)",
    subtitle: "Plush booth seating ideal for post-session squad catch-ups.",
    price: 1200,
    priceUnit: "table cover",
    badge: "Popular",
  },
  {
    id: "turf-deck",
    title: "Open-Air Club Deck",
    subtitle: "Breezy sunset deck overlooking the club grounds.",
    price: 600,
    priceUnit: "table cover",
  },
  {
    id: "platter-enquiry",
    title: "Group / Match-Day Platter Enquiry",
    subtitle: "Custom sliders, hydration pitchers & high-protein team platters.",
    price: 4500,
    priceUnit: "estimated platter",
    badge: "Custom Catering",
    isEstimate: true,
  },
];

const CAFE_SLOTS: BookingSlot[] = [
  { id: "cf-morning", label: "Morning Brew", time: "07:30 AM – 11:00 AM", period: "Morning" },
  { id: "cf-lunch", label: "Lunch Lounge", time: "12:30 PM – 03:30 PM", period: "Morning" },
  { id: "cf-sunset", label: "Sunset Refuel", time: "05:00 PM – 07:30 PM", period: "Evening" },
  { id: "cf-dinner", label: "Evening Supper", time: "07:45 PM – 10:30 PM", period: "Evening" },
];

export default function CafeExperience({
  hero,
  overview,
}: {
  hero: CafeHeroData;
  overview: CafeOverviewData;
}) {
  const [mode, setMode] = useState<"booking" | "catering">("booking");
  const [selectedOptionId, setSelectedOptionId] = useState("team-booth");
  const [selectedSlotId, setSelectedSlotId] = useState("cf-sunset");

  const handleCardSelect = (id: string) => {
    setSelectedOptionId(id);
    if (id === "platter-enquiry") {
      setMode("catering");
    }
    document
      .getElementById("booking-panel")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="porunai-bg-shine">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#F5C724]/15 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F4F6F5] leading-[1.1]">
              {hero.title}
            </h1>
            <p className="text-base sm:text-lg text-[#B5C7BF] max-w-2xl leading-relaxed">
              {hero.subtitle}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#booking-panel"
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-6 py-3 text-sm font-bold text-[#081116] transition"
              >
                <span>Reserve Table or Platter</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md rounded-3xl border border-[#F5C724]/30 bg-[#081116]/80 p-3 shadow-2xl">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <img
                  src="/images/cafe.jpg"
                  alt="Porunai Club Cafe"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081116]/80 via-transparent to-transparent" />
                <img
                  src="/images/mascot-cafe.webp"
                  alt="Porunai Cafe Mascot"
                  className="absolute bottom-2 right-2 h-24 w-24 sm:h-28 sm:w-28 object-contain drop-shadow-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seating / Experience Cards */}
      <section className="py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6F5]">
                {overview.heading}
              </h2>
              <p className="mt-1 text-sm text-[#B5C7BF]">{overview.subheading}</p>
            </div>

            <div className="inline-flex rounded-full bg-[#081116] p-1 border border-[#F5C724]/30 self-start">
              <button
                type="button"
                onClick={() => setMode("booking")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "booking"
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                <Coffee className="h-3.5 w-3.5" />
                Table / Booth Booking
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("catering");
                  setSelectedOptionId("platter-enquiry");
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "catering"
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                <UtensilsCrossed className="h-3.5 w-3.5" />
                Team / Catering Enquiry
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CAFE_OPTIONS.map((opt) => {
              const active = opt.id === selectedOptionId;
              return (
                <div
                  key={opt.id}
                  onClick={() => handleCardSelect(opt.id)}
                  className={`porunai-card-shine rounded-3xl p-5 cursor-pointer flex flex-col justify-between ${
                    active ? "ring-2 ring-[#F5C724]" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F5C724]">
                        {opt.priceUnit}
                      </span>
                      {opt.badge && (
                        <span className="rounded-full bg-[#F5C724]/15 border border-[#F5C724]/40 px-2.5 py-0.5 text-[10px] font-bold text-[#F5C724]">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#F4F6F5]">
                      {opt.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#B5C7BF] leading-relaxed">
                      {opt.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xl font-extrabold text-[#F5C724]">
                      ₹{opt.price.toLocaleString("en-IN")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {active ? "Selected" : "Select"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Split Booking / Catering Panel */}
      <SplitBookingPanel
        facility="Club Cafe"
        heading={
          mode === "catering"
            ? "Team & Custom Catering Enquiry"
            : "Reserve Your Table or Booth"
        }
        subheading={
          mode === "catering"
            ? "Plan post-match platters, corporate lunches, or custom hydration bars."
            : "Pick your seating, date, and dining slot with ₹0.00 direct booking fee."
        }
        options={CAFE_OPTIONS}
        selectedOptionId={selectedOptionId}
        onSelectOption={setSelectedOptionId}
        slots={CAFE_SLOTS}
        selectedSlotId={selectedSlotId}
        onSelectSlot={setSelectedSlotId}
        countLabel={mode === "catering" ? "Platter Packs" : "Tables / Booths"}
        defaultCount={1}
        maxCount={10}
        isEnquiryMode={mode === "catering"}
        primaryCtaLabel={
          mode === "catering" ? "Submit Catering Enquiry" : "Confirm Table Booking"
        }
        extraNotesPlaceholder="e.g. Dietary preferences, allergies, or match-day timing..."
      />
    </div>
  );
}
