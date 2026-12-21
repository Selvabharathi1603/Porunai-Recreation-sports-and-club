"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { getGsap } from "@/lib/gsap";
import { API_BASE_URL } from "@/lib/api";
import {
  BookNowCombo,
  BookNowQuote,
  BookNowServiceInfo,
  BookNowServiceSlug,
  BookNowSnapshot,
  ItineraryDraftItem,
  formatPaise,
} from "@/types/bookNow";
import BookNowCheckoutDrawer from "./BookNowCheckoutDrawer";

interface BookNowExperienceProps {
  initialSnapshot: BookNowSnapshot | null;
}

interface SlotOption {
  resource_id?: string;
  start_time: string;
  end_time: string;
  label: string;
  available: boolean;
  reason?: string | null;
  price_paise?: number;
  remaining?: number;
}

function getTodayIso(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export default function BookNowExperience({ initialSnapshot }: BookNowExperienceProps) {
  const [snap, setSnap] = useState<BookNowSnapshot | null>(initialSnapshot);
  const [retrying, setRetrying] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);
  const heroH1Ref = useRef<HTMLHeadingElement>(null);

  const [activeTab, setActiveTab] = useState<"combos" | "choose" | "build">("combos");
  const [selectedServiceDrawer, setSelectedServiceDrawer] = useState<BookNowServiceInfo | null>(null);

  // Single-service drawer state
  const [svcDate, setSvcDate] = useState<string>(getTodayIso);
  const [svcSport, setSvcSport] = useState<string>("football");
  const [svcResourceId, setSvcResourceId] = useState<string>("");
  const [svcCount, setSvcCount] = useState<number>(1);
  const [svcSlots, setSvcSlots] = useState<SlotOption[]>([]);
  const [svcLoadingSlots, setSvcLoadingSlots] = useState(false);
  const [svcSelectedSlot, setSvcSelectedSlot] = useState<SlotOption | null>(null);
  const [svcOccasion, setSvcOccasion] = useState("Birthday Celebration");

  // Help Me Choose state
  const [qIndex, setQIndex] = useState(0);
  const [qGroupType, setQGroupType] = useState("Friends");
  const [qActivities, setQActivities] = useState<BookNowServiceSlug[]>(["turf", "pool"]);
  const [qPeople, setQPeople] = useState(4);
  const [qBudget, setQBudget] = useState<string>("");
  const [qStayMins, setQStayMins] = useState(180);
  const [qDate, setQDate] = useState<string>(getTodayIso);
  const [recLoading, setRecLoading] = useState(false);
  const [recMatches, setRecMatches] = useState<
    Array<{
      id: string;
      title: string;
      activities: ItineraryDraftItem[];
      estimated_total_paise: number;
      reason: string;
      is_enquiry: boolean;
    }>
  >([]);
  const [recMessage, setRecMessage] = useState<string | null>(null);

  // Build Your Own Itinerary state
  const [itinerary, setItinerary] = useState<ItineraryDraftItem[]>([]);
  const [activePackageId, setActivePackageId] = useState<string | null>(null);
  const [quote, setQuote] = useState<BookNowQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  // Builder add-activity form
  const [addSlug, setAddSlug] = useState<BookNowServiceSlug>("turf");
  const [addDate, setAddDate] = useState<string>(getTodayIso);
  const [addTime, setAddTime] = useState<string>("09:00");
  const [addCount, setAddCount] = useState<number>(2);

  // Checkout drawer state
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutActivities, setCheckoutActivities] = useState<ItineraryDraftItem[]>([]);
  const [checkoutQuote, setCheckoutQuote] = useState<BookNowQuote | null>(null);
  const [checkoutPkgId, setCheckoutPkgId] = useState<string | null>(null);

  // GSAP subtle hero reveal & parallax (respecting reduced motion)
  useEffect(() => {
    if (!heroRef.current) return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();
    mm.add({ reduceMotion: "(prefers-reduced-motion: reduce)" }, (ctx) => {
      if ((ctx.conditions as { reduceMotion: boolean }).reduceMotion) return;
      if (heroH1Ref.current) {
        gsap.fromTo(
          heroH1Ref.current,
          { y: 12, autoAlpha: 0.9 },
          { y: 0, autoAlpha: 1, duration: 0.45, ease: "power2.out", clearProps: "transform" }
        );
      }
      if (heroBgRef.current) {
        gsap.to(heroBgRef.current, {
          y: 16,
          ease: "none",
          scrollTrigger: { trigger: heroRef.current, start: "top top", end: "bottom top", scrub: true },
        });
      }
    }, heroRef);
    return () => mm.revert();
  }, []);

  // Load real availability when service drawer opens or inputs change
  const fetchServiceAvailability = useCallback(async (svc: BookNowServiceInfo, date: string, resId: string, count: number) => {
    setSvcLoadingSlots(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/book-now/availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_slug: svc.slug,
          date,
          resource_id: resId || undefined,
          participant_count: count,
        }),
      });
      const json = await res.json().catch(() => ({}));
      setSvcSlots(Array.isArray(json.slots) ? json.slots : []);
    } catch {
      setSvcSlots([]);
    } finally {
      setSvcLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedServiceDrawer) return;
    const timer = window.setTimeout(() => {
      void fetchServiceAvailability(selectedServiceDrawer, svcDate, svcResourceId, svcCount);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [selectedServiceDrawer, svcDate, svcResourceId, svcCount, fetchServiceAvailability]);

  // Recompute server quote whenever Build Your Own itinerary changes
  useEffect(() => {
    if (itinerary.length === 0) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setQuoteLoading(true);
      fetch(`${API_BASE_URL}/api/book-now/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activities: itinerary, package_id: activePackageId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (active && data) setQuote(data);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setQuoteLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [itinerary, activePackageId]);

  const effectiveQuote = itinerary.length === 0 ? null : quote;

  const scrollToSection = (sectionId: string, focusId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      document.getElementById(focusId)?.focus({ preventScroll: true });
    }, 220);
  };

  const openSingleCheckout = async () => {
    if (!selectedServiceDrawer || !svcSelectedSlot) return;
    const item: ItineraryDraftItem = {
      clientId: `single-${Date.now()}`,
      service_slug: selectedServiceDrawer.slug,
      resource_id: svcSelectedSlot.resource_id || svcResourceId || undefined,
      sport_slug: selectedServiceDrawer.slug === "turf" ? svcSport : undefined,
      title: selectedServiceDrawer.name,
      booking_date: svcDate,
      start_time: svcSelectedSlot.start_time,
      end_time: svcSelectedSlot.end_time,
      duration_mins: selectedServiceDrawer.slug === "turf" ? 75 : 60,
      participant_count: svcCount,
      occasion: selectedServiceDrawer.slug === "banquet" ? svcOccasion : undefined,
    };
    const res = await fetch(`${API_BASE_URL}/api/book-now/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activities: [item] }),
    });
    const q = await res.json();
    setCheckoutActivities([item]);
    setCheckoutQuote(q);
    setCheckoutPkgId(null);
    setSelectedServiceDrawer(null);
    setCheckoutOpen(true);
  };

  const handleOpenCombo = async (combo: BookNowCombo, customise: boolean) => {
    const date = getTodayIso();
    const mapped: ItineraryDraftItem[] = combo.items.map((ci, idx) => ({
      clientId: `combo-${combo.id}-${idx}-${Date.now()}`,
      service_slug: ci.service_slug,
      title: ci.title,
      booking_date: date,
      start_time: idx === 0 ? "09:00" : idx === 1 ? "10:30" : "12:00",
      duration_mins: ci.default_duration_mins,
      participant_count: combo.min_participants,
    }));

    if (customise) {
      setItinerary(mapped);
      setActivePackageId(combo.id);
      setActiveTab("build");
      return;
    }

    const res = await fetch(`${API_BASE_URL}/api/book-now/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activities: mapped, package_id: combo.id }),
    });
    const q = await res.json();
    setCheckoutActivities(mapped);
    setCheckoutQuote(q);
    setCheckoutPkgId(combo.id);
    setCheckoutOpen(true);
  };

  const handleRunRecommendations = async () => {
    setRecLoading(true);
    setRecMessage(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/book-now/recommendations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupType: qGroupType,
          activities: qActivities,
          peopleCount: qPeople,
          budgetInr: qBudget ? Number(qBudget) : null,
          stayMinutes: qStayMins,
          date: qDate,
        }),
      });
      const json = await res.json();
      setRecMatches(Array.isArray(json.matches) ? json.matches : []);
      setRecMessage(json.constraintMessage || null);
    } finally {
      setRecLoading(false);
    }
  };

  const handleSuggestTimings = async () => {
    if (itinerary.length === 0) return;
    const res = await fetch(`${API_BASE_URL}/api/book-now/suggest-timings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activities: itinerary, startFrom: itinerary[0].start_time || "09:00" }),
    });
    const json = await res.json();
    if (Array.isArray(json.activities)) {
      setItinerary(json.activities);
    }
  };

  const sortedItinerary = useMemo(
    () =>
      [...itinerary].sort((a, b) =>
        `${a.booking_date}:${a.start_time}`.localeCompare(`${b.booking_date}:${b.start_time}`)
      ),
    [itinerary]
  );

  if (!snap) {
    return (
      <div className="min-h-[60vh] bg-[#0B1B14] text-white flex flex-col items-center justify-center p-8 text-center space-y-4">
        <p className="text-sm text-white/85">
          Unable to load Book Now configuration right now. Ensure the backend server on port 4000 is restarted, then retry.
        </p>
        <button
          type="button"
          disabled={retrying}
          onClick={async () => {
            setRetrying(true);
            try {
              const res = await fetch(`${API_BASE_URL}/api/book-now`, { cache: "no-store" });
              if (res.ok) setSnap((await res.json()) as BookNowSnapshot);
            } finally {
              setRetrying(false);
            }
          }}
          className="rounded-full bg-[#F5C724] px-6 py-2.5 text-xs font-bold text-[#122B21] cursor-pointer"
        >
          {retrying ? "Retrying..." : "Retry"}
        </button>
      </div>
    );
  }

  const hero = snap.sections?.hero || {};
  const svcSec = snap.sections?.services || {};
  const btSec = snap.sections?.better_together || {};
  const uiAssets = snap.sections?.ui_assets || {};

  return (
    <div className="bg-[#0B1B14] text-white">
      {/* SECTION 01 — Your Day. Your Way. */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-[#122B21] pt-[96px] pb-12 sm:pb-14 border-b border-white/10"
      >
        {hero.heroImageUrl && (
          <div ref={heroBgRef} className="hidden md:block pointer-events-none absolute -top-4 -bottom-4 inset-x-0">
            <img
              src={hero.heroImageUrl}
              alt="Porunai Sports Club sunrise"
              style={{ objectPosition: `${hero.focalX ?? 65}% ${hero.focalY ?? 60}%` }}
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, #122B21 0%, rgba(18,43,33,0.92) 45%, rgba(18,43,33,0.45) 100%)",
              }}
            />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-5">
            {hero.heroImageUrl && (
              <div className="md:hidden overflow-hidden rounded-2xl border border-white/15 aspect-[16/9]">
                <img
                  src={hero.heroImageUrl}
                  alt="Porunai Club"
                  style={{ objectPosition: `${hero.focalX ?? 65}% ${hero.focalY ?? 60}%` }}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="space-y-2.5">
              <h1
                ref={heroH1Ref}
                className="font-editorial text-4xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.06] text-white"
              >
                {hero.headingEn || "Your Day. Your Way."}
              </h1>
              {/* Gold itinerary line motif starting under hero headline */}
              <div className="h-[3px] w-24 rounded-full bg-[#F5C724]" />
            </div>

            <p className="text-base sm:text-lg text-white/85 leading-relaxed">
              {hero.descriptionEn || "Choose one activity or plan a whole day at Porunai."}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => scrollToSection("choose-experience", "choose-experience-heading")}
                className="rounded-full bg-[#F5C724] hover:bg-[#fed93c] px-6 py-3 min-h-[46px] text-sm font-bold text-[#122B21] shadow-lg transition cursor-pointer"
              >
                {hero.singleCtaEn || "Single Service"}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("better-together", "better-together-heading")}
                className="rounded-full border border-[#F5C724]/60 bg-[#0B1B14]/70 hover:bg-[#17362A] px-6 py-3 min-h-[46px] text-sm font-semibold text-white transition cursor-pointer"
              >
                {hero.comboCtaEn || "Combo Experiences"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 — Choose Your Experience */}
      <section
        id="choose-experience"
        className="bg-[#0B1B14] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-white/10"
      >
        <div className="mx-auto max-w-[1200px] space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2
                id="choose-experience-heading"
                tabIndex={-1}
                className="font-editorial text-3xl sm:text-4xl font-semibold text-white focus:outline-none"
              >
                {svcSec.headingEn || "Choose Your Experience"}
              </h2>
              <p className="text-base text-white/80">
                {svcSec.subheadingEn || "Book a pitch, swim session, workspace, or enquire about the hall."}
              </p>
            </div>

            {svcSec.showCafeVisitLink !== false && snap.cafeInfo && (
              <Link
                href={snap.cafeInfo.href || "/cafe"}
                className="text-sm font-semibold text-[#F5C724] hover:underline underline-offset-4 min-h-[44px] inline-flex items-center"
              >
                {svcSec.cafeLinkLabelEn || "Visit Café"} (Visit-Only)
              </Link>
            )}
          </div>

          {/* Horizontal swipeable row on phones, balanced grid on desktop */}
          <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto md:overflow-visible pb-2 md:pb-0 snap-x snap-mandatory">
            {snap.services.map((svc) => (
              <article
                key={svc.slug}
                className="group shrink-0 w-[82%] sm:w-[48%] md:w-auto snap-start rounded-2xl border border-white/12 bg-[#122B21]/80 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {svc.imageUrl && (
                    <div className="aspect-[16/10] overflow-hidden bg-[#0B1B14]">
                      <img
                        src={svc.imageUrl}
                        alt={svc.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.035]"
                      />
                    </div>
                  )}
                  <div className="p-4 sm:p-5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-editorial text-xl font-semibold text-white">{svc.name}</h3>
                      <span className="text-[11px] font-semibold text-[#F5C724]">
                        {svc.capability === "ENQUIRY_ONLY" ? "Enquiry" : `${svc.horizonDays}d window`}
                      </span>
                    </div>
                    <p className="text-sm text-white/80 leading-snug">{svc.description}</p>
                    <div className="pt-1 text-sm font-bold text-[#F5C724] tabular-nums">
                      {svc.startingPricePaise !== null
                        ? `From ${formatPaise(svc.startingPricePaise)} / ${svc.priceUnit}`
                        : "Custom Hall Quote"}
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedServiceDrawer(svc);
                      setSvcSelectedSlot(null);
                      setSvcResourceId(svc.resources?.[0]?.id || "");
                      setSvcCount(1);
                    }}
                    className="w-full rounded-full bg-[#F5C724] hover:bg-[#fed93c] py-2.5 min-h-[44px] text-xs font-bold text-[#122B21] transition cursor-pointer"
                  >
                    {svc.actionLabel}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 03 — Better Together */}
      <section
        id="better-together"
        className="bg-[#122B21] py-12 sm:py-16 px-4 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-[1200px] space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2
              id="better-together-heading"
              tabIndex={-1}
              className="font-editorial text-3xl sm:text-4xl font-semibold text-white focus:outline-none"
            >
              {btSec.headingEn || "Better Together"}
            </h2>
            <p className="text-base text-white/80">
              {btSec.subheadingEn || "Pick a curated combo, let us guide you, or build your own day."}
            </p>
          </div>

          {/* Accessible Tab Bar with Gold Indicator */}
          <div
            role="tablist"
            aria-label="Multi-activity booking options"
            className="flex overflow-x-auto border-b border-white/15 gap-6"
          >
            {(
              [
                ["combos", btSec.tabCombosEn || "Curated Combos"],
                ["choose", btSec.tabChooseEn || "Help Me Choose"],
                ["build", btSec.tabBuildEn || "Build Your Own"],
              ] as const
            ).map(([key, label]) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(key)}
                  className={`pb-3 min-h-[44px] text-sm font-bold whitespace-nowrap border-b-2 transition-colors duration-200 cursor-pointer ${
                    active
                      ? "border-[#F5C724] text-[#F5C724]"
                      : "border-transparent text-white/75 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* PANEL A — Curated Combos */}
          {activeTab === "combos" && (
            <div className="space-y-4">
              {snap.combos.length === 0 ? (
                <div className="rounded-2xl border border-white/15 bg-[#0B1B14]/80 p-8 text-center space-y-3">
                  <p className="text-base text-white/85">
                    Curated combos are currently being updated. Plan your exact mix of Turf, Swimming, and Co-working in Build Your Own.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("build")}
                    className="rounded-full bg-[#F5C724] px-6 py-2.5 min-h-[44px] text-xs font-bold text-[#122B21] cursor-pointer"
                  >
                    Open Build Your Own
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {snap.combos.map((combo) => (
                    <article
                      key={combo.id}
                      className="rounded-2xl border border-white/15 bg-[#0B1B14]/85 overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {combo.cover_image_url && (
                          <div className="aspect-[16/9] bg-[#122B21]">
                            <img src={combo.cover_image_url} alt={combo.title} className="h-full w-full object-cover" />
                          </div>
                        )}
                        <div className="p-5 space-y-2.5">
                          <h3 className="font-editorial text-2xl font-semibold text-white">{combo.title}</h3>
                          <p className="text-xs font-semibold text-[#F5C724]">{combo.subtitle}</p>
                          <p className="text-sm text-white/80 leading-relaxed">{combo.description}</p>
                          <div className="text-xs text-white/70 tabular-nums">
                            {combo.min_participants}–{combo.max_participants} guests · {combo.total_duration_mins} mins total
                          </div>
                        </div>
                      </div>

                      <div className="px-5 pb-5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleOpenCombo(combo, false)}
                          className="flex-1 rounded-full bg-[#F5C724] py-2.5 min-h-[44px] text-xs font-bold text-[#122B21] cursor-pointer"
                        >
                          {combo.requires_approval ? "Request Combo" : "Book Combo"}
                        </button>
                        {combo.allow_customise && (
                          <button
                            type="button"
                            onClick={() => void handleOpenCombo(combo, true)}
                            className="rounded-full border border-white/25 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white hover:border-[#F5C724] cursor-pointer"
                          >
                            Customise
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PANEL B — Help Me Choose */}
          {activeTab === "choose" && (
            <div className="rounded-2xl border border-white/15 bg-[#0B1B14]/85 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  {uiAssets.compassSvgUrl && (
                    <img src={uiAssets.compassSvgUrl} alt="" className="h-9 w-9 object-contain" />
                  )}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#F5C724]">
                      Question {qIndex + 1} of 6
                    </div>
                    <h3 className="font-editorial text-2xl font-semibold text-white">
                      {qIndex === 0 && "Who is coming?"}
                      {qIndex === 1 && "Which activities interest you?"}
                      {qIndex === 2 && "How many people?"}
                      {qIndex === 3 && "What is your total group budget?"}
                      {qIndex === 4 && "How long can you stay?"}
                      {qIndex === 5 && "What date would you like to visit?"}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQIndex(0);
                    setRecMatches([]);
                    setRecMessage(null);
                  }}
                  className="text-xs font-semibold text-white/75 hover:text-white cursor-pointer"
                >
                  Start Over
                </button>
              </div>

              <div className="min-h-[110px]">
                {qIndex === 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {["Solo", "Family", "Friends", "Colleagues", "Celebration group"].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setQGroupType(opt)}
                        className={`rounded-full px-4 py-2.5 min-h-[44px] text-xs font-semibold cursor-pointer ${
                          qGroupType === opt
                            ? "bg-[#F5C724] text-[#122B21] font-bold"
                            : "border border-white/20 text-white/85"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {qIndex === 1 && (
                  <div className="flex flex-wrap gap-2.5">
                    {(["turf", "pool", "coworking", "banquet"] as const).map((slug) => {
                      const active = qActivities.includes(slug);
                      return (
                        <button
                          key={slug}
                          type="button"
                          onClick={() =>
                            setQActivities((prev) =>
                              prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]
                            )
                          }
                          className={`rounded-full px-4 py-2.5 min-h-[44px] text-xs font-semibold uppercase cursor-pointer ${
                            active
                              ? "bg-[#F5C724] text-[#122B21] font-bold"
                              : "border border-white/20 text-white/85"
                          }`}
                        >
                          {slug}
                        </button>
                      );
                    })}
                  </div>
                )}

                {qIndex === 2 && (
                  <div className="max-w-xs space-y-2">
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={qPeople}
                      onChange={(e) => setQPeople(Math.max(1, Number(e.target.value || 1)))}
                      className="w-full rounded-xl border border-white/20 bg-[#122B21] px-4 py-2.5 text-sm text-white"
                    />
                  </div>
                )}

                {qIndex === 3 && (
                  <div className="flex flex-wrap gap-2.5 items-center">
                    {["", "1500", "2500", "4000"].map((b) => (
                      <button
                        key={b || "flex"}
                        type="button"
                        onClick={() => setQBudget(b)}
                        className={`rounded-full px-4 py-2.5 min-h-[44px] text-xs font-semibold cursor-pointer ${
                          qBudget === b
                            ? "bg-[#F5C724] text-[#122B21] font-bold"
                            : "border border-white/20 text-white/85"
                        }`}
                      >
                        {b ? `Up to ₹${b}` : "Flexible"}
                      </button>
                    ))}
                  </div>
                )}

                {qIndex === 4 && (
                  <div className="flex flex-wrap gap-2.5">
                    {[90, 150, 240, 360].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setQStayMins(m)}
                        className={`rounded-full px-4 py-2.5 min-h-[44px] text-xs font-semibold cursor-pointer ${
                          qStayMins === m
                            ? "bg-[#F5C724] text-[#122B21] font-bold"
                            : "border border-white/20 text-white/85"
                        }`}
                      >
                        {Math.round(m / 60 * 10) / 10} hours
                      </button>
                    ))}
                  </div>
                )}

                {qIndex === 5 && (
                  <input
                    type="date"
                    min={getTodayIso()}
                    value={qDate}
                    onChange={(e) => setQDate(e.target.value)}
                    className="rounded-xl border border-white/20 bg-[#122B21] px-4 py-2.5 text-sm text-white"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  disabled={qIndex === 0}
                  onClick={() => setQIndex((i) => Math.max(0, i - 1))}
                  className="rounded-full border border-white/25 px-5 py-2.5 min-h-[44px] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  Back
                </button>
                {qIndex < 5 ? (
                  <button
                    type="button"
                    onClick={() => setQIndex((i) => Math.min(5, i + 1))}
                    className="rounded-full bg-[#F5C724] px-6 py-2.5 min-h-[44px] text-xs font-bold text-[#122B21] cursor-pointer"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleRunRecommendations()}
                    disabled={recLoading}
                    className="rounded-full bg-[#F5C724] px-6 py-2.5 min-h-[44px] text-xs font-bold text-[#122B21] cursor-pointer"
                  >
                    {recLoading ? "Matching..." : "See Matches"}
                  </button>
                )}
              </div>

              {recMessage && (
                <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-100">
                  {recMessage}
                </div>
              )}

              {recMatches.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  {recMatches.map((m) => (
                    <div key={m.id} className="rounded-2xl border border-[#F5C724]/35 bg-[#122B21] p-4 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="font-editorial text-xl font-semibold text-white">{m.title}</div>
                        <p className="text-xs text-white/80">{m.reason}</p>
                        <div className="text-sm font-bold text-[#F5C724] tabular-nums">
                          {m.is_enquiry ? "Enquiry" : formatPaise(m.estimated_total_paise)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setItinerary(
                            m.activities.map((a, idx) => ({
                              ...a,
                              clientId: `rec-${idx}-${Date.now()}`,
                              title: a.service_slug.toUpperCase(),
                            }))
                          );
                          setActivePackageId(null);
                          setActiveTab("build");
                        }}
                        className="rounded-full bg-[#F5C724] py-2 min-h-[40px] text-xs font-bold text-[#122B21] cursor-pointer"
                      >
                        Open in Build Your Own
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PANEL C — Build Your Own */}
          {activeTab === "build" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Activity Adder */}
              <div className="lg:col-span-7 rounded-2xl border border-white/15 bg-[#0B1B14]/85 p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-editorial text-2xl font-semibold text-white">
                    Add Activity to Your Day
                  </h3>
                  {itinerary.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => void handleSuggestTimings()}
                      className="rounded-full border border-[#F5C724]/50 px-4 py-2 min-h-[40px] text-xs font-semibold text-[#F5C724] cursor-pointer"
                    >
                      Suggest Timings
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] text-white/75">Facility</span>
                    <select
                      value={addSlug}
                      onChange={(e) => setAddSlug(e.target.value as BookNowServiceSlug)}
                      className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                    >
                      <option value="turf">FIFA Turf Arena</option>
                      <option value="pool">25m Saltwater Pool</option>
                      <option value="coworking">Tech Co-Work</option>
                      <option value="banquet">Grand Banquet Hall (Enquiry)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-white/75">Date</span>
                    <input
                      type="date"
                      min={getTodayIso()}
                      value={addDate}
                      onChange={(e) => setAddDate(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-white/75">Start Time</span>
                    <input
                      type="time"
                      value={addTime}
                      onChange={(e) => setAddTime(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-white/75">People</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={addCount}
                      onChange={(e) => setAddCount(Math.max(1, Number(e.target.value || 1)))}
                      className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const matched = snap.services.find((s) => s.slug === addSlug);
                    setItinerary((prev) => [
                      ...prev,
                      {
                        clientId: `custom-${Date.now()}`,
                        service_slug: addSlug,
                        title: matched?.name || addSlug.toUpperCase(),
                        booking_date: addDate,
                        start_time: addTime,
                        duration_mins: addSlug === "turf" ? 75 : addSlug === "coworking" ? 120 : 60,
                        participant_count: addCount,
                      },
                    ]);
                  }}
                  className="rounded-full bg-[#F5C724] hover:bg-[#fed93c] px-6 py-2.5 min-h-[44px] text-xs font-bold text-[#122B21] cursor-pointer"
                >
                  Add to Itinerary
                </button>
              </div>

              {/* Right: Sticky Your Day at Porunai Itinerary */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl border border-[#F5C724]/35 bg-[#0B1B14] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <h3 className="font-editorial text-2xl font-semibold text-white">
                    Your Day at Porunai
                  </h3>
                  <span className="text-xs font-semibold text-[#F5C724] tabular-nums">
                    {sortedItinerary.length} stop(s)
                  </span>
                </div>

                {sortedItinerary.length === 0 ? (
                  <div className="py-6 text-center space-y-3">
                    {uiAssets.routeSvgUrl && (
                      <img src={uiAssets.routeSvgUrl} alt="" className="mx-auto h-10 w-10 object-contain opacity-80" />
                    )}
                    <p className="text-xs text-white/75">
                      Add one or more activities on the left to build your schedule and view live pricing.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {sortedItinerary.map((act, idx) => {
                      const qLine = effectiveQuote?.lines?.find((l) => l.index === itinerary.indexOf(act));
                      return (
                        <div key={act.clientId} className="relative pl-5 border-l-2 border-[#F5C724]/60 space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-bold text-white">
                              {idx + 1}. {act.title}
                            </span>
                            <span className="text-xs font-bold text-[#F5C724] tabular-nums">
                              {qLine ? (qLine.is_enquiry ? "Enquiry" : formatPaise(qLine.total_paise)) : "—"}
                            </span>
                          </div>
                          <div className="text-xs text-white/75 tabular-nums">
                            {act.booking_date} · {act.start_time} · {act.duration_mins}m · {act.participant_count} guest(s)
                          </div>
                          {qLine && !qLine.available && (
                            <div className="text-[11px] font-semibold text-red-300">
                              {qLine.conflictReason || "Unavailable at this time"}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setItinerary((prev) => prev.filter((x) => x.clientId !== act.clientId))
                            }
                            className="text-[11px] text-red-300 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      );
                    })}

                    {effectiveQuote && (
                      <div className="border-t border-white/15 pt-3 space-y-1 text-xs">
                        <div className="flex justify-between text-white/75">
                          <span>Subtotal</span>
                          <span className="tabular-nums">{formatPaise(effectiveQuote.subtotal_paise)}</span>
                        </div>
                        {effectiveQuote.discount_paise > 0 && (
                          <div className="flex justify-between text-emerald-300">
                            <span>Savings</span>
                            <span className="tabular-nums">-{formatPaise(effectiveQuote.discount_paise)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-base font-bold text-white pt-1">
                          <span>Total</span>
                          <span className="tabular-nums text-[#F5C724]">
                            {quoteLoading ? "Calculating..." : formatPaise(effectiveQuote.total_paise)}
                          </span>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={quoteLoading || !effectiveQuote || effectiveQuote.hasConflict}
                      onClick={() => {
                        setCheckoutActivities(sortedItinerary);
                        setCheckoutQuote(effectiveQuote);
                        setCheckoutPkgId(activePackageId);
                        setCheckoutOpen(true);
                      }}
                      className="w-full rounded-full bg-[#F5C724] hover:bg-[#fed93c] py-3 min-h-[44px] text-xs font-bold text-[#122B21] cursor-pointer disabled:opacity-50"
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Single Service Slot Drawer */}
      {selectedServiceDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedServiceDrawer.name}
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedServiceDrawer(null)}
        >
          <div
            className="h-full w-full max-w-lg overflow-y-auto bg-[#0B1B14] border-l border-[#F5C724]/30 p-5 sm:p-7 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-white">
                  {selectedServiceDrawer.name}
                </h2>
                <p className="text-xs text-white/70">{selectedServiceDrawer.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedServiceDrawer(null)}
                className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Back
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-white/75">Date</span>
                <input
                  type="date"
                  min={getTodayIso()}
                  value={svcDate}
                  onChange={(e) => setSvcDate(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                />
              </label>

              {selectedServiceDrawer.slug === "turf" ? (
                <label className="space-y-1">
                  <span className="text-[11px] text-white/75">Sport (Same Pitch)</span>
                  <select
                    value={svcSport}
                    onChange={(e) => setSvcSport(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                  >
                    {(selectedServiceDrawer.sports || [{ slug: "football", name_en: "Football" }]).map((sp) => (
                      <option key={sp.slug} value={sp.slug}>
                        {sp.name_en}
                      </option>
                    ))}
                  </select>
                </label>
              ) : selectedServiceDrawer.slug === "banquet" ? (
                <label className="space-y-1">
                  <span className="text-[11px] text-white/75">Occasion</span>
                  <input
                    type="text"
                    value={svcOccasion}
                    onChange={(e) => setSvcOccasion(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                  />
                </label>
              ) : (
                <label className="space-y-1">
                  <span className="text-[11px] text-white/75">Resource</span>
                  <select
                    value={svcResourceId}
                    onChange={(e) => setSvcResourceId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                  >
                    {(selectedServiceDrawer.resources || []).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {selectedServiceDrawer.slug !== "turf" && (
                <label className="space-y-1">
                  <span className="text-[11px] text-white/75">
                    {selectedServiceDrawer.slug === "banquet" ? "Guests (max 50)" : "Count"}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={selectedServiceDrawer.slug === "banquet" ? 50 : 20}
                    value={svcCount}
                    onChange={(e) => setSvcCount(Math.max(1, Number(e.target.value || 1)))}
                    className="w-full rounded-xl border border-white/15 bg-[#122B21] px-3 py-2 text-xs text-white"
                  />
                </label>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#F5C724]">Available Timings</div>
              {svcLoadingSlots ? (
                <div className="text-xs text-white/70 py-4">Checking live availability...</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {svcSlots.map((slot) => {
                    const selected = svcSelectedSlot?.start_time === slot.start_time;
                    return (
                      <button
                        key={slot.start_time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSvcSelectedSlot(slot)}
                        className={`rounded-xl border p-3 text-left text-xs transition cursor-pointer disabled:opacity-40 ${
                          selected
                            ? "border-[#F5C724] bg-[#122B21] text-white"
                            : "border-white/12 bg-[#122B21]/50 text-white/85 hover:border-[#F5C724]/50"
                        }`}
                      >
                        <div className="font-semibold tabular-nums">{slot.label}</div>
                        <div className="text-[11px] text-[#F5C724] tabular-nums">
                          {!slot.available
                            ? slot.reason || "Unavailable"
                            : slot.price_paise
                            ? formatPaise(slot.price_paise)
                            : "Available"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!svcSelectedSlot}
              onClick={() => void openSingleCheckout()}
              className="w-full rounded-full bg-[#F5C724] hover:bg-[#fed93c] py-3 min-h-[44px] text-sm font-bold text-[#122B21] cursor-pointer disabled:opacity-40"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Unified Checkout Overlay */}
      <BookNowCheckoutDrawer
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        activities={checkoutActivities}
        packageId={checkoutPkgId}
        quote={checkoutQuote}
        passSvgUrl={uiAssets.bookingPassSvgUrl}
        confirmedSvgUrl={uiAssets.confirmedSvgUrl}
        termsNote={snap.sections?.checkout?.termsNoteEn}
      />
    </div>
  );
}
