"use client";

import React, { useState } from "react";
import { ArrowDownRight, CheckCircle2, Sparkles, Users } from "lucide-react";
import SplitBookingPanel, {
  BookingOption,
  BookingSlot,
} from "@/components/booking/SplitBookingPanel";

export interface BanquetHeroData {
  eyebrow: string;
  tamilTag: string;
  title: string;
  subtitle: string;
}

export interface BanquetOverviewData {
  heading: string;
  subheading: string;
}

const BANQUET_OPTIONS: BookingOption[] = [
  {
    id: "grand-reception",
    title: "Grand Reception",
    subtitle: "Up to 250 guests • Stage lighting, acoustic PA & bridal suite.",
    price: 45000,
    priceUnit: "per session",
    badge: "Signature",
    isEstimate: true,
  },
  {
    id: "corporate-summit",
    title: "Corporate Summit",
    subtitle: "Theatre/boardroom seating, 4K LED wall & executive tea service.",
    price: 28000,
    priceUnit: "per session",
    isEstimate: true,
  },
  {
    id: "private-milestone",
    title: "Private Milestone",
    subtitle: "Birthdays, anniversaries & intimate family dinners (up to 80).",
    price: 18500,
    priceUnit: "per session",
    badge: "Popular",
    isEstimate: true,
  },
  {
    id: "full-day-hold",
    title: "Full-Day Exclusive Hold",
    subtitle: "Complete 14-hour hall & pre-function lawn access.",
    price: 68000,
    priceUnit: "full day",
    isEstimate: true,
  },
];

const BANQUET_SLOTS: BookingSlot[] = [
  { id: "bq-morning", label: "Morning Session", time: "07:00 AM – 02:00 PM", period: "Morning" },
  { id: "bq-evening", label: "Evening Gala", time: "04:00 PM – 11:00 PM", period: "Evening" },
  { id: "bq-fullday", label: "Full Day Hold", time: "07:00 AM – 11:00 PM", period: "Full Day" },
];

export default function BanquetExperience({
  hero,
  overview,
}: {
  hero: BanquetHeroData;
  overview: BanquetOverviewData;
}) {
  const [selectedOptionId, setSelectedOptionId] = useState("grand-reception");
  const [selectedSlotId, setSelectedSlotId] = useState("bq-evening");

  const handleCardSelect = (id: string) => {
    setSelectedOptionId(id);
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
                <span>Request Banquet Date</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md rounded-3xl border border-[#F5C724]/30 bg-[#081116]/80 p-3 shadow-2xl">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <img
                  src="/images/Banqurt hall.jpg"
                  alt="Porunai Grand Banquet Hall"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081116]/80 via-transparent to-transparent" />
                <img
                  src="/images/mascot-banquethall.webp"
                  alt="Porunai Banquet Mascot"
                  className="absolute bottom-2 right-2 h-24 w-24 sm:h-28 sm:w-28 object-contain drop-shadow-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hall Setup / Package Cards */}
      <section className="py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6F5]">
              {overview.heading}
            </h2>
            <p className="mt-1 text-sm text-[#B5C7BF]">{overview.subheading}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BANQUET_OPTIONS.map((opt) => {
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
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5C724]">
                        <Users className="h-3.5 w-3.5" />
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

      {/* Split Enquiry Panel */}
      <SplitBookingPanel
        facility="Grand Banquet"
        heading="Banquet Date & Event Enquiry"
        subheading="Check availability, choose your hall setup, and receive an instant concierge reference."
        options={BANQUET_OPTIONS}
        selectedOptionId={selectedOptionId}
        onSelectOption={setSelectedOptionId}
        slots={BANQUET_SLOTS}
        selectedSlotId={selectedSlotId}
        onSelectSlot={setSelectedSlotId}
        countLabel="Event Days / Units"
        defaultCount={1}
        maxCount={5}
        isEnquiryMode
        primaryCtaLabel="Submit Banquet Enquiry"
        extraNotesPlaceholder="e.g. Expected guest count (150), veg/non-veg catering, stage decor..."
      />
    </div>
  );
}
