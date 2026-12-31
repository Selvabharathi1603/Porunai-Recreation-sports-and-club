"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { CmsPreviewPayload } from "@/components/admin/cms/CmsEditorWorkspace";
import type { AboutBundle } from "@/types/aboutCms";
import type { CafeSnapshot } from "@/types/cafeCms";
import type { BanquetBundle } from "@/components/client/banquet/banquetTypes";
import type { CoworkingBundle } from "@/components/client/coworking/coworkingTypes";
import { DEFAULT_HOME_MOTION_SETTINGS, type GlobalHomeCmsBundle, type FooterCmsData } from "@/types/homeCms";
import type { Sections } from "@/components/client/turf/presentation";
import type { BookNowSnapshot } from "@/types/bookNow";
import type { Board } from "@/lib/eventBoard";
import type { TestimonialsPreviewData } from "@/components/client/home/TestimonialsSection";
import PoolDraftPreview from "@/components/admin/cms/PoolDraftPreview";

const About = dynamic(() => import("@/components/client/about/AboutExperience"));
const Cafe = dynamic(() => import("@/components/client/cafe/CafeExperience"));
const Banquet = dynamic(() => import("@/components/client/banquet/BanquetExperience"));
const Coworking = dynamic(() => import("@/components/client/coworking/CoworkingExperience"));
const Hero = dynamic(() => import("@/components/client/home/HeroSection"));
const Services = dynamic(() => import("@/components/client/home/ServicesSection"));
const Membership = dynamic(() => import("@/components/client/home/MembershipSection"));
const Founder = dynamic(() => import("@/components/client/home/FounderSection"));
const Reels = dynamic(() => import("@/components/client/home/ReelsGridSection"));
const HomeAvailability = dynamic(() => import("@/components/client/home/HomeAvailabilitySection"));
const Footer = dynamic(() => import("@/components/client/layout/ClubFooter"));
const TurfHero = dynamic(() => import("@/components/client/turf/TurfHeroSection"));
const TurfArena = dynamic(() => import("@/components/client/turf/TurfArenaShowcase"));
const BookingHero = dynamic(() => import("@/components/client/book-now/BookNowHero"));
const Announcements = dynamic(() => import("@/components/client/Announcements"));
const Testimonials = dynamic(() => import("@/components/client/home/TestimonialsSection"));

function PreviewContent({ page, data, section }: CmsPreviewPayload) {
  const selected = (data as { sections?: Record<string, { isVisible?: boolean; is_visible?: boolean }> }).sections?.[section || ""];
  if (!["about", "cafe", "banquet", "coworking"].includes(page) && (selected?.isVisible === false || selected?.is_visible === false)) return <p className="p-12 text-white/80">This section is hidden on the website.</p>;
  if (page === "about") return <About bundle={data as AboutBundle} isPreview previewSection={section} />;
  if (page === "cafe") return <Cafe initialSnapshot={data as CafeSnapshot} isPreview previewSection={section} />;
  if (page === "banquet") return <Banquet initialBundle={data as BanquetBundle} isPreview previewSection={section} />;
  if (page === "coworking") return <Coworking initialBundle={data as CoworkingBundle} isPreview previewSection={section} />;
  if (page === "pool") return <PoolDraftPreview data={data} section={section} />;
  if (page === "events") return <Announcements placement="home" previewBoard={data as Pick<Board, "heading" | "items">} />;
  if (page === "turf") {
    const sections = data as Sections;
    return <>{section !== "arena" && sections.hero?.is_visible !== false && <TurfHero sections={sections} />}{section === "arena" && sections.arena?.is_visible !== false && <TurfArena sections={sections} />}</>;
  }
  if (page === "booking") {
    return <BookingHero hero={data as NonNullable<BookNowSnapshot["sections"]["hero"]>} />;
  }
  const home = data as GlobalHomeCmsBundle & { footer?: FooterCmsData; testimonials?: TestimonialsPreviewData };
  const settings = { ...DEFAULT_HOME_MOTION_SETTINGS, ...home.motion_settings, intensity: "off" as const };
  // Preview the selected homepage section, so editing never requires finding it below the fold.
  if (section === "services") return <Services loading={false} data={home.services} motionSettings={settings} />;
  if (section === "membership") return <Membership loading={false} data={home.membership_section} motionSettings={settings} />;
  if (section === "reels") return <Reels loading={false} data={home.reels_grid} motionSettings={settings} />;
  if (section === "availability") return <HomeAvailability data={home.home_availability} motionEnabled={false} />;
  if (section === "founder") return <Founder loading={false} data={home.founder_section} motionSettings={settings} />;
  if (section === "footer") return <Footer previewData={home.footer} />;
  if (section === "testimonials") return <Testimonials previewData={home.testimonials} motionSettings={settings} />;
  return <Hero loading={false} data={home.hero} motionSettings={settings} />;
}

export default function DraftPreviewPage() {
  const [payload, setPayload] = useState<CmsPreviewPayload>();
  useEffect(() => {
    const section = payload?.section;
    const page = payload?.page;
    const banquetIds: Record<string, string> = { occasions: "banquet-occasions", venue_layout: "banquet-venue", packages: "banquet-packages", gallery: "banquet-gallery", enquiry: "banquet-enquiry" };
    const selector = section && ["about", "cafe", "coworking"].includes(page || "")
      ? `[data-preview-section="${CSS.escape(section)}"]`
      : page === "banquet" && section && banquetIds[section] ? `#${banquetIds[section]}` : "";
    const move = () => {
      const target = selector ? document.querySelector(selector) : null;
      if (target) { target.scrollIntoView({ block: "start", behavior: "instant" }); return true; }
      return false;
    };
    window.scrollTo({ top: 0, behavior: "instant" });
    if (!selector || move()) return;
    const observer = new MutationObserver(() => { if (move()) observer.disconnect(); });
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = window.setTimeout(() => observer.disconnect(), 5000);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, [payload?.page, payload?.section]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== window.location.origin) return;
      if (event.data?.type === "porunai-preview-focus" && typeof event.data.text === "string") {
        const text = event.data.text.toLowerCase();
        const match = Array.from(document.querySelectorAll("h1,h2,h3,h4,p,span")).find(el =>
          el.childElementCount === 0 && el.textContent?.trim().toLowerCase() === text);
        if (match) {
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          match.scrollIntoView({ block: "center", behavior: reduce ? "instant" : "smooth" });
          match.animate([
            { outline: "2px solid #f5c724", outlineOffset: "5px" },
            { outline: reduce ? "2px solid #f5c724" : "2px solid transparent", outlineOffset: "5px" },
          ], { duration: 900 });
        }
        return;
      }
      if (event.data?.type !== "porunai-cms-preview") return;
      const next = event.data.payload;
      if (!next || !["about", "cafe", "banquet", "coworking", "home", "turf", "pool", "booking", "events"].includes(next.page) || !next.data || typeof next.data !== "object") return;
      setPayload(next);
    };
    window.addEventListener("message", receive);
    if (window.parent !== window) window.parent.postMessage({ type: "porunai-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);
  // Page actions are read-only in this frame; the parent holds all saving/publishing controls.
  return <div onClickCapture={event => {
    if ((event.target as Element).closest("a,button")) { event.preventDefault(); event.stopPropagation(); }
  }} onSubmitCapture={event => { event.preventDefault(); event.stopPropagation(); }}>
    {payload ? <PreviewContent {...payload} /> : <p className="p-8 text-white/70">Open a page editor to view its draft.</p>}
  </div>;
}
