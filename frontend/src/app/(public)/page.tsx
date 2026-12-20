"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useEffect, useState } from "react";
import HeroSection from "@/components/client/home/HeroSection";
import ServicesSection from "@/components/client/home/ServicesSection";
import ReelsGridSection from "@/components/client/home/ReelsGridSection";
import MembershipSection from "@/components/client/home/MembershipSection";
import FounderSection from "@/components/client/home/FounderSection";
import TestimonialsSection from "@/components/client/home/TestimonialsSection";
import { GlobalHomeCmsBundle } from "@/types/homeCms";

const API_BASE = API_BASE_URL;

export default function HomePage() {
  const [bundle, setBundle] = useState<GlobalHomeCmsBundle>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/cms/global`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.sections) {
          setBundle(data.sections as GlobalHomeCmsBundle);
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

  return (
    <>
      <HeroSection data={bundle.hero} loading={loading} />
      <ServicesSection data={bundle.services} loading={loading} />
      <ReelsGridSection data={bundle.reels_grid} loading={loading} />
      <MembershipSection data={bundle.membership_section} loading={loading} />
      <FounderSection data={bundle.founder_section} loading={loading} />
      <TestimonialsSection />
    </>
  );
}
