"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useEffect, useState } from "react";
import GoldenSignatureIntro from "@/components/client/home/GoldenSignatureIntro";
import HeroSection from "@/components/client/home/HeroSection";
import Announcements from "@/components/client/Announcements";
import ServicesSection from "@/components/client/home/ServicesSection";
import ReelsGridSection from "@/components/client/home/ReelsGridSection";
import HomeAvailabilitySection from "@/components/client/home/HomeAvailabilitySection";
import MembershipSection from "@/components/client/home/MembershipSection";
import FounderSection from "@/components/client/home/FounderSection";
import TestimonialsSection from "@/components/client/home/TestimonialsSection";
import {
  DEFAULT_HOME_MOTION_SETTINGS,
  GlobalHomeCmsBundle,
  HomeMotionSettings,
} from "@/types/homeCms";

const API_BASE = API_BASE_URL;

export default function HomePage() {
  const [bundle, setBundle] = useState<GlobalHomeCmsBundle>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let request: AbortController | undefined;
    const refresh = () => {
      if (document.hidden || request) return;
      const controller = new AbortController();
      request = controller;
      void fetch(`${API_BASE}/api/cms/global`, { cache: "no-store", signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (controller.signal.aborted || !data?.sections) return;
          const incoming = data.sections as GlobalHomeCmsBundle;
          setBundle((previous) => {
            const keys = Object.keys(incoming) as (keyof GlobalHomeCmsBundle)[];
            let changed = keys.length !== Object.keys(previous).length;
            const entries = keys.map((key) => {
              if (JSON.stringify(previous[key]) === JSON.stringify(incoming[key])) {
                return [key, previous[key]];
              }
              changed = true;
              return [key, incoming[key]];
            });
            return changed ? Object.fromEntries(entries) as GlobalHomeCmsBundle : previous;
          });
        })
        .catch(() => {})
        .finally(() => {
          request = undefined;
          if (!controller.signal.aborted) setLoading(false);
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

  const motionSettings: HomeMotionSettings = {
    ...DEFAULT_HOME_MOTION_SETTINGS,
    ...(bundle.motion_settings || {}),
  };

  return (
    <>
      <GoldenSignatureIntro
        enabled={motionSettings.firstVisitIntro && motionSettings.intensity !== "off"}
        loading={loading}
      />
      <HeroSection data={bundle.hero} loading={loading} motionSettings={motionSettings} />
      <ServicesSection data={bundle.services} loading={loading} motionSettings={motionSettings} />
      <Announcements placement="home" motionEnabled={motionSettings.intensity !== "off"} />
      <ReelsGridSection data={bundle.reels_grid} loading={loading} motionSettings={motionSettings} />
      <HomeAvailabilitySection data={bundle.home_availability} motionEnabled={motionSettings.intensity !== "off"} />
      <MembershipSection data={bundle.membership_section} loading={loading} motionSettings={motionSettings} />
      <FounderSection data={bundle.founder_section} loading={loading} motionSettings={motionSettings} />
      <TestimonialsSection motionSettings={motionSettings} />
    </>
  );
}
