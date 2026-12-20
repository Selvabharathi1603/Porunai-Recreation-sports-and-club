"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useEffect, useState } from "react";
import { ArrowDownRight, CheckCircle2, Coffee, UtensilsCrossed } from "lucide-react";
import SplitBookingPanel, {
  BookingOption,
  BookingSlot,
} from "@/components/client/booking/SplitBookingPanel";

const API_BASE = API_BASE_URL;

export interface CafeHeroData {
  eyebrow: string;
  tamilTag: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  mascotUrl?: string;
}

export interface CafeOverviewData {
  heading: string;
  subheading: string;
}

interface CafeResourceRow {
  id: string;
  name: string;
  capacity: number;
  metadata_json?: {
    code?: string;
    subtitle?: string;
    base_rate?: number;
    price_unit?: string;
    badge?: string;
    is_estimate?: boolean;
  };
}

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
  const [heroData, setHeroData] = useState<CafeHeroData>(hero);
  const [overviewData, setOverviewData] = useState<CafeOverviewData>(overview);
  const [options, setOptions] = useState<BookingOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"booking" | "catering">("booking");
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("cf-sunset");

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/cms/cafe`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.sections?.hero) setHeroData((prev) => ({ ...prev, ...data.sections.hero }));
        if (data.sections?.overview) setOverviewData((prev) => ({ ...prev, ...data.sections.overview }));
        if (Array.isArray(data.resources)) {
          const mapped: BookingOption[] = (data.resources as CafeResourceRow[]).map((r) => ({
            id: r.metadata_json?.code || String(r.id),
            title: r.name,
            subtitle: r.metadata_json?.subtitle || "Club Cafe seating",
            price: Number(r.metadata_json?.base_rate ?? 299),
            priceUnit: r.metadata_json?.price_unit || "table cover",
            badge: r.metadata_json?.badge,
            isEstimate: Boolean(r.metadata_json?.is_estimate),
          }));
          setOptions(mapped);
          if (mapped.length > 0) {
            setSelectedOptionId((cur) => cur || mapped[0].id);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
    <div className="bg-[#0b1b14] text-[#F7F4EB]">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#F5C724]/15 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F4F6F5] leading-[1.1]">
              {heroData.title}
            </h1>
            <p className="text-base sm:text-lg text-[#B5C7BF] max-w-2xl leading-relaxed">
              {heroData.subtitle}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#booking-panel"
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-6 py-3 text-sm font-bold text-[#122B21] transition"
              >
                <span>Reserve Table or Platter</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md rounded-3xl border border-[#F5C724]/30 bg-[#122B21]/80 p-3 shadow-2xl">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <img
                  src={heroData.imageUrl || "/images/cafe.jpg"}
                  alt="Porunai Club Cafe"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1b14]/80 via-transparent to-transparent" />
                <img
                  src={heroData.mascotUrl || "/images/mascot-cafe.webp"}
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
                {overviewData.heading}
              </h2>
              <p className="mt-1 text-sm text-[#B5C7BF]">{overviewData.subheading}</p>
            </div>

            <div className="inline-flex rounded-full bg-[#122B21] p-1 border border-[#F5C724]/30 self-start">
              <button
                type="button"
                onClick={() => setMode("booking")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "booking"
                    ? "bg-[#F5C724] text-[#122B21]"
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
                    ? "bg-[#F5C724] text-[#122B21]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                <UtensilsCrossed className="h-3.5 w-3.5" />
                Team / Catering Enquiry
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-52 rounded-3xl bg-[#122B21]/70 border border-white/10" />
              ))}
            </div>
          ) : options.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#122B21]/80 p-8 text-center text-sm text-[#B5C7BF]">
              No Cafe seating options are currently published in PostgreSQL.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {options.map((opt) => {
                const active = opt.id === selectedOptionId;
                return (
                  <div
                    key={opt.id}
                    onClick={() => handleCardSelect(opt.id)}
                    className={`rounded-3xl border border-[#F5C724]/25 bg-[#122B21]/90 p-5 cursor-pointer flex flex-col justify-between transition hover:border-[#F5C724]/60 ${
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
          )}
        </div>
      </section>

      {/* Split Booking / Catering Panel */}
      {options.length > 0 && (
        <SplitBookingPanel
          facility="Club Cafe"
          themeVariant="forest"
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
          options={options}
          selectedOptionId={selectedOptionId || options[0].id}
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
      )}
    </div>
  );
}
