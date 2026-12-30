"use client";

import { ManagedImage, ManagedVideo } from "@/components/shared/ManagedMedia";
import { useEffect, useRef } from "react";
import { ArrowRight, Calendar, ArrowDown } from "lucide-react";
import styles from "./pool-experience.module.css";

export default function PoolHero({
  title,
  subtitle,
  operatingHours = "06:00 AM – 06:00 PM",
  videoUrl = "/videos/pool/hero-blue-water.webm",
  posterUrl = "/images/swiiming pool.jpg",
  primaryCtaLabel = "Book Swim Slot",
  primaryCtaTarget = "#pool-booking",
  secondaryCtaLabel = "Academy Enquiry",
  secondaryCtaTarget = "#pool-academy",
  specs,
}: {
  eyebrow: string;
  tamilTag: string;
  title: string;
  subtitle: string;
  operatingHours?: string;
  videoUrl?: string;
  posterUrl?: string;
  primaryCtaLabel?: string;
  primaryCtaTarget?: string;
  secondaryCtaLabel?: string;
  secondaryCtaTarget?: string;
  specs?: Array<{ id: string; label: string; value: string }>;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    const section = sectionRef.current;
    if (!video || !section) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const syncPlayback = () => {
      if (visible && !motion.matches && !document.hidden) {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };
    const observer = typeof IntersectionObserver === "undefined" ? null :
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncPlayback();
      }, { threshold: 0.1 });
    observer?.observe(section);
    motion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    syncPlayback();
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [videoUrl]);

  const scrollToSection = (id: string, focusHeadingId?: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
    if (focusHeadingId) {
      window.setTimeout(() => {
        const heading = document.getElementById(focusHeadingId);
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
      }, reduced ? 0 : 500);
    }
  };

  const handleCta = (target: string, defaultId: string, focusHeadingId?: string) => {
    if (target.startsWith("#")) {
      scrollToSection(target.slice(1), focusHeadingId);
      return;
    }
    if (/^https?:\/\//i.test(target) || target.startsWith("/")) {
      window.location.href = target;
      return;
    }
    scrollToSection(defaultId, focusHeadingId);
  };

  const displaySpecs =
    Array.isArray(specs) && specs.length > 0
      ? specs.map((s) => (s.id === "hours" && !s.value ? operatingHours : s.value))
      : ["25m · 6 Lanes", "4ft – 6ft Depth", "UV + Low-Chlorine Ozone", operatingHours];

  return (
    <section ref={sectionRef} data-pool-hero className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroCopy}>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          <div className={styles.heroActions}>
            <button type="button" className={styles.primaryButton}
              onClick={() => handleCta(primaryCtaTarget, "pool-booking", "pool-booking-heading")}>
              <Calendar size={17} aria-hidden="true" />
              {primaryCtaLabel}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            <button type="button" className={styles.secondaryButton}
              onClick={() => handleCta(secondaryCtaTarget, "pool-academy", "pool-academy-heading")}>
              {secondaryCtaLabel}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className={styles.mediaFrame} aria-hidden="true">
          <div className={styles.mediaWindow}>
            <ManagedImage src={posterUrl} alt="" className={styles.poster} loading="eager" />
            <ManagedVideo key={videoUrl} ref={videoRef} loop muted playsInline
              preload="metadata" poster={posterUrl} src={videoUrl}
              onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
              className={styles.video} />
          </div>
          <svg className={styles.lanes} viewBox="0 0 600 420" preserveAspectRatio="none">
            <path d="M-80 320 C 100 300 130 100 340 75 S 570 30 690 -65" />
            <path d="M-80 355 C 100 335 140 135 350 110 S 580 65 690 -30" />
            <path d="M-80 390 C 100 370 150 170 360 145 S 590 100 690 5" />
          </svg>
        </div>
        <div className={styles.specs}>
          {displaySpecs.map((val, idx) => (
            <span key={idx}>{val}</span>
          ))}
        </div>
        <button type="button" className={styles.downButton}
          onClick={() => scrollToSection("pool-cleaning")}
          aria-label="Scroll to pool maintenance section">
          <ArrowDown size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
