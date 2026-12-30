"use client";


import { API_BASE_URL } from "@/lib/api";
import React, { useEffect, useRef, useState } from "react";
import styles from "./pool-experience.module.css";
import PoolHero from "@/components/client/pool/PoolHero";
import PoolCleaningSection, { type PoolCleaningItem } from "@/components/client/pool/PoolCleaningSection";
import PoolTrustSection, { type PoolTrustFeatureCms, type PoolTrustMediaCms } from "@/components/client/pool/PoolTrustSection";
import PoolBookingSection from "@/components/client/pool/PoolBookingSection";
import PoolAcademyEnquiry, { type PoolAcademyProgrammeCms, type PoolHelpMeChooseCms } from "@/components/client/pool/PoolAcademyEnquiry";
import PoolCoachesSection, { type PoolCoachCmsItem } from "@/components/client/pool/PoolCoachesSection";
import PoolFinalCta from "@/components/client/pool/PoolFinalCta";

const API_BASE = API_BASE_URL;

export interface PoolHeroData {
  eyebrow: string;
  tamilTag: string;
  title: string;
  subtitle: string;
}

export interface PoolOverviewData {
  heading: string;
  subheading: string;
}

interface CmsSectionRow {
  section_key: string;
  is_visible: boolean;
  content_json?: Record<string, unknown>;
}

export default function PoolExperience({
  hero,
}: {
  hero: PoolHeroData;
  overview: PoolOverviewData;
}) {
  const [operatingHours,setOperatingHours]=useState("06:00 AM – 06:00 PM");
  const [cmsMap, setCmsMap] = useState<Record<string, CmsSectionRow>>({});
  const experienceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = experienceRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.setAttribute("data-pool-visible", "");
          observer.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    root.querySelectorAll(":scope > section:not([data-pool-hero])").forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [cmsMap]);

  useEffect(() => {
    let request: AbortController | undefined;
    const refresh = () => {
      if (document.hidden || request) return;
      const controller = new AbortController();
      request = controller;
      void fetch(`${API_BASE}/api/pool/cms`, { cache: "no-store", signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (controller.signal.aborted || !data) return;
          if (data.schedule) {
            const clock = (h: number) => `${String(h % 12 || 12).padStart(2, "0")}:00 ${h >= 12 ? "PM" : "AM"}`;
            const nextHours = `${clock(Number(data.schedule.open_hour))} – ${clock(Number(data.schedule.close_hour))}`;
            setOperatingHours((prev) => (prev === nextHours ? prev : nextHours));
          }
          if (Array.isArray(data.sections)) {
            const next: Record<string, CmsSectionRow> = {};
            for (const row of data.sections as CmsSectionRow[]) {
              next[row.section_key] = row;
            }
            setCmsMap((prev) =>
              JSON.stringify(prev) === JSON.stringify(next) ? prev : next
            );
          }
        })
        .catch(() => {})
        .finally(() => {
          request = undefined;
        });
    };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      request?.abort();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const heroRow = cmsMap.hero;
  const heroJson = (heroRow?.content_json?.heroData as Record<string, unknown> | undefined) || {};
  const cleaningJson = cmsMap.cleaning?.content_json?.maintenanceList as
    | PoolCleaningItem[]
    | undefined;
  const trustMediaJson = cmsMap.trust?.content_json?.trustMedia as
    | PoolTrustMediaCms
    | undefined;
  const trustFeaturesJson = cmsMap.trust?.content_json?.trustFeatures as
    | PoolTrustFeatureCms[]
    | undefined;
  const bookingRow = cmsMap.booking;
  const bookingJson =
    (bookingRow?.content_json?.bookingCms as {
      heading?: string;
      mascotImage?: string;
      mascotEnabled?: boolean;
    } | undefined) || {};
  const academyProgrammes = cmsMap.academy?.content_json?.programmes as
    | PoolAcademyProgrammeCms[]
    | undefined;
  const helpMeChooseJson = cmsMap.helpMeChoose?.content_json?.helpMeChoose as
    | PoolHelpMeChooseCms
    | undefined;
  const coachesJson = cmsMap.coaches?.content_json?.coaches as
    | PoolCoachCmsItem[]
    | undefined;
  const finalCtaJson = (cmsMap.finalCta?.content_json?.finalCta as
    | {
        heading?: string;
        desc?: string;
        primaryLabel?: string;
        primaryTarget?: string;
        secondaryLabel?: string;
        secondaryTarget?: string;
      }
    | undefined) || {};

  const isVis = (key: string) => (cmsMap[key] ? cmsMap[key].is_visible : true);
  const rawOrder = cmsMap.visibility?.content_json?.sectionOrder;
  const DEFAULT_ORDER = ["hero", "cleaning", "trust", "booking", "academy", "coaches", "finalCta"];
  const sectionOrder = Array.isArray(rawOrder) && rawOrder.length > 0
    ? (rawOrder as string[])
    : DEFAULT_ORDER;

  const renderSection = (key: string) => {
    if (!isVis(key)) return null;
    switch (key) {
      case "hero":
        return (
          <PoolHero
            key="hero"
            eyebrow={(heroJson.eyebrow as string) || hero.eyebrow}
            tamilTag={(heroJson.tamilTag as string) || hero.tamilTag}
            title={(heroJson.title as string) || hero.title}
            subtitle={(heroJson.subtitle as string) || hero.subtitle}
            operatingHours={operatingHours}
            videoUrl={heroJson.videoUrl as string | undefined}
            posterUrl={heroJson.posterUrl as string | undefined}
            primaryCtaLabel={heroJson.primaryCtaLabel as string | undefined}
            primaryCtaTarget={heroJson.primaryCtaTarget as string | undefined}
            secondaryCtaLabel={heroJson.secondaryCtaLabel as string | undefined}
            secondaryCtaTarget={heroJson.secondaryCtaTarget as string | undefined}
            specs={heroJson.specs as Array<{ id: string; label: string; value: string }> | undefined}
          />
        );
      case "cleaning":
        return <PoolCleaningSection key="cleaning" items={cleaningJson} />;
      case "trust":
        return (
          <PoolTrustSection
            key="trust"
            trustMedia={trustMediaJson}
            features={trustFeaturesJson}
          />
        );
      case "booking":
        return (
          <PoolBookingSection
            key="booking"
            heading={bookingJson.heading}
            mascotImage={bookingJson.mascotImage}
            mascotEnabled={bookingJson.mascotEnabled}
          />
        );
      case "academy":
        return (
          <PoolAcademyEnquiry
            key="academy"
            programmes={academyProgrammes}
            helpMeChoose={helpMeChooseJson}
            helpMeChooseVisible={isVis("helpMeChoose")}
          />
        );
      case "coaches":
        return <PoolCoachesSection key="coaches" coaches={coachesJson} />;
      case "finalCta":
        return (
          <PoolFinalCta
            key="finalCta"
            heading={finalCtaJson.heading}
            desc={finalCtaJson.desc}
            primaryLabel={finalCtaJson.primaryLabel}
            primaryTarget={finalCtaJson.primaryTarget}
            secondaryLabel={finalCtaJson.secondaryLabel}
            secondaryTarget={finalCtaJson.secondaryTarget}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div ref={experienceRef}
      style={{ fontFamily: "'Manrope', system-ui, sans-serif" }}
      className={`${styles.experience} bg-[var(--porumai-background)] text-[var(--porumai-white)] overflow-x-clip`}
    >
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Noto+Sans+Tamil:wght@500;700&display=swap");
      `}</style>

      {sectionOrder.map(renderSection)}
    </div>
  );
}
