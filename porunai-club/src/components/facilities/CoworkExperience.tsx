"use client";

import React, { useState } from "react";
import {
  Wifi,
  Headphones,
  Zap,
  Coffee,
  CheckCircle2,
  ArrowDownRight,
} from "lucide-react";
import SplitBookingPanel, {
  BookingOption,
} from "@/components/booking/SplitBookingPanel";

export interface CoworkHeroData {
  eyebrow: string;
  title: string;
  subtitle: string;
  tamilTag: string;
}

export interface CoworkOverviewData {
  heading: string;
  subheading: string;
}

const COWORK_OPTIONS: BookingOption[] = [
  {
    id: "day-pass",
    title: "Executive Day Pass",
    subtitle: "Ergonomic hot-desk, 1 Gbps fiber, and 1 artisan coffee included.",
    price: 450,
    priceUnit: "per day",
    badge: "Popular",
  },
  {
    id: "weekly-flexi",
    title: "Weekly Flexi-Desk",
    subtitle: "7 consecutive days of priority lounge & quiet-zone access.",
    price: 2200,
    priceUnit: "per week",
    badge: "Save 30%",
  },
  {
    id: "monthly-dedicated",
    title: "Dedicated Monthly Desk",
    subtitle: "24/7 biometric access, lockable pedestal, and locker.",
    price: 6500,
    priceUnit: "per month",
  },
  {
    id: "meeting-pod",
    title: "4K Meeting Pod (6-Seater)",
    subtitle: "Acoustic glass pod with 65\" 4K display & conferencing mic.",
    price: 900,
    priceUnit: "per hour",
    badge: "4K AV",
  },
];

const AMENITIES = [
  {
    icon: Wifi,
    title: "1 Gbps Dual-ISP Fiber",
    desc: "Zero-drop enterprise Wi-Fi 6E",
  },
  {
    icon: Headphones,
    title: "Acoustic Pods",
    desc: "Sound-isolated call & focus booths",
  },
  {
    icon: Zap,
    title: "100% Power Backup",
    desc: "Instant UPS + DG redundancy",
  },
  {
    icon: Coffee,
    title: "Club Cafe Perk",
    desc: "Complimentary filter coffee & tea",
  },
];

export default function CoworkExperience({
  hero,
  overview,
}: {
  hero: CoworkHeroData;
  overview: CoworkOverviewData;
}) {
  const [selectedOptionId, setSelectedOptionId] = useState<string>("day-pass");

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
                <span>Reserve Your Desk</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md rounded-3xl border border-[#F5C724]/30 bg-[#081116]/80 p-3 shadow-2xl">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <img
                  src="/images/co working space.jpg"
                  alt="Porunai Executive Co-Working Lounge"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081116]/80 via-transparent to-transparent" />
                <img
                  src="/images/mascot-cowork.webp"
                  alt="Porunai Co-Work Mascot"
                  className="absolute bottom-2 right-2 h-24 w-24 sm:h-28 sm:w-28 object-contain drop-shadow-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Amenity Strip */}
      <section className="border-b border-white/10 bg-[#081116]/70 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {AMENITIES.map((a) => {
            const Icon = a.icon;
            return (
              <div
                key={a.title}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0f1e26]/70 p-3.5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#17362A] text-[#F5C724]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#F4F6F5]">
                    {a.title}
                  </div>
                  <div className="text-[11px] text-[#B5C7BF]">{a.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pass / Workspace Cards */}
      <section className="py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6F5]">
              {overview.heading}
            </h2>
            <p className="mt-1 text-sm text-[#B5C7BF]">{overview.subheading}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {COWORK_OPTIONS.map((opt) => {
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
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#F5C724]">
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

      {/* Split Booking Panel */}
      <SplitBookingPanel
        facility="Co-Work"
        heading="Reserve Your Co-Work Pass or Pod"
        subheading="Pick your date(s), workspace tier, and seat count. Instant confirmation with ₹0.00 direct booking fee."
        options={COWORK_OPTIONS}
        selectedOptionId={selectedOptionId}
        onSelectOption={setSelectedOptionId}
        countLabel="Desks / Seats"
        defaultCount={1}
        maxCount={12}
        extraNotesPlaceholder="e.g. Quiet zone preference, monitor stand, or team seating..."
      />
    </div>
  );
}
