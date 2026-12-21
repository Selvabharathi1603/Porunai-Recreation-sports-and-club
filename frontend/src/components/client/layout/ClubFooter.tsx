"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, Camera, MapPin, MessageCircle, Play } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { FooterCmsData } from "@/types/homeCms";
import { useToast } from "@/components/shared/ToastContext";

const API_BASE = API_BASE_URL;

const DEFAULT_FOOTER: FooterCmsData = {
  tagline: "நம்ம நெல்லை, நம்ம கெத்து — Play. Work. Celebrate. Unwind.",
  hoursLocationText: "Open Daily 5:30 AM – 11:00 PM · Porunai Riverfront, Tirunelveli",
  wordmark: "Porunai",
  ctaLabel: "Book Your Visit",
  ctaHref: "/turf#book-slots",
  inputPlaceholder: "WhatsApp number or email",
  noSpamCaption: "Instant match alerts & club updates. Zero spam, ever.",
  mascotUrl: "/images/footer-mascot.png",
  mascotVisible: true,
  columns: [
    {
      title: "Arenas",
      links: [
        { label: "FIFA Turf & Cricket", href: "/turf" },
        { label: "Saltwater Pool", href: "/pool" },
        { label: "Tech Co-Work", href: "/coworking" },
        { label: "Grand Banquet", href: "/banquet" },
        { label: "Club Cafe", href: "/cafe" },
      ],
    },
    {
      title: "Club",
      links: [
        { label: "Memberships", href: "/membership" },
        { label: "All-Access Passes", href: "/passes" },
        { label: "My Bookings", href: "/my-bookings" },
        { label: "About Us", href: "/about" },
      ],
    },
    {
      title: "Policies & Legal",
      links: [
        { label: "Club Etiquette & Safety", href: "/about#safety" },
        { label: "Cancellation & Refund", href: "/about#refunds" },
        { label: "Privacy Policy", href: "/about#privacy" },
      ],
    },
  ],
  socialLinks: [
    { label: "Instagram", href: "https://instagram.com", platform: "instagram" },
    { label: "YouTube", href: "https://youtube.com", platform: "youtube" },
    { label: "WhatsApp", href: "https://wa.me/916381406998", platform: "whatsapp" },
    { label: "Google Maps", href: "https://maps.google.com", platform: "maps" },
  ],
};

export default function ClubFooter() {
  const pathname = usePathname();
  const isCafe = pathname === "/cafe";
  const isHome = pathname === "/";
  const prefersReducedMotion = useReducedMotion();
  const { showToast } = useToast();
  const [footer, setFooter] = useState<FooterCmsData>(DEFAULT_FOOTER);
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribedMsg, setSubscribedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/cms/global`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.sections?.footer) {
          setFooter({ ...DEFAULT_FOOTER, ...data.sections.footer });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim() || submitting) return;
    setErrorMsg(null);
    setSubscribedMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/club-updates/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact: contact.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Unable to subscribe.";
        setErrorMsg(msg);
        showToast(msg, "error");
        setSubmitting(false);
        return;
      }
      setSubscribedMsg("You're on the Porunai match alerts list!");
      showToast("Subscribed to Club Updates & Match Alerts!");
      setContact("");
    } catch {
      setErrorMsg("Unable to reach server.");
      showToast("Unable to reach server.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.footer
      initial={prefersReducedMotion ? false : { opacity: 0.92, clipPath: "inset(6% 0 0 0)" }}
      whileInView={{ opacity: 1, clipPath: "inset(0% 0 0 0)" }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="relative bg-[#122B21] text-[#F4F6F5]"
    >
      <div className="bg-[#122B21] py-5 sm:py-7 px-4 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Left Brand: Plain typography on /cafe; logo elsewhere */}
            <div className="md:col-span-4 space-y-2.5">
              <Link href="/" className="inline-block" aria-label="Porunai Sports & Recreation Club">
                {isCafe ? (
                  <span className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5C724]">
                    Porunai
                  </span>
                ) : (
                  <img
                    src="/images/porunai-logo-en.png"
                    alt="Porunai Sports and Recreation Club"
                    className="w-[115px] sm:w-[140px] h-auto object-contain"
                  />
                )}
              </Link>
              <p className="text-xs sm:text-sm text-[#F7F4EB]/90 max-w-xs leading-snug font-medium">
                {footer.tagline}
              </p>
            </div>

            {/* Dynamic PostgreSQL Link Columns */}
            {(() => {
              const visibleCols = (footer.columns || []).filter((c) => (c.links || []).length > 0);
              if (visibleCols.length === 0) return null;
              const colsCls =
                visibleCols.length === 1
                  ? "grid-cols-1"
                  : visibleCols.length === 2
                  ? "grid-cols-2"
                  : visibleCols.length === 3
                  ? "grid-cols-2 sm:grid-cols-3"
                  : "grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]";
              return (
                <div className={`md:col-span-8 grid ${colsCls} gap-4 sm:gap-6`}>
                  {visibleCols.map((col) => (
                    <div key={col.title} className="space-y-2">
                      <h3 className="text-xs font-bold text-[#F5C724]">{col.title}</h3>
                      <ul className="space-y-1.5 text-xs text-[#F7F4EB]/80">
                        {(col.links || []).map((lnk) => (
                          <li key={lnk.label}>
                            <Link
                              href={lnk.href}
                              className="hover:text-[#F5C724] transition-colors"
                            >
                              {lnk.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Compact Notched Bottom Card (Warm Ivory #F7F4EB) */}
          <div className="relative">
            {/* Operating hours/location positioned along stepped notch edge */}
            <div className="hidden lg:flex justify-end pr-6 pb-1.5 text-[11px] font-semibold text-[#F7F4EB]/85">
              {footer.hoursLocationText}
            </div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative rounded-[26px] bg-[#F7F4EB] text-[#122B21] p-5 sm:px-8 sm:py-5 shadow-2xl overflow-hidden"
            >
              {/* Top Row: Porunai Wordmark + Gold CTA */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 sm:pb-4 border-b border-[#122B21]/12">
                <div className="flex items-start gap-1">
                  <span className="text-3xl sm:text-5xl font-black tracking-tight text-[#122B21]">
                    {footer.wordmark || "Porunai"}
                  </span>
                  <span className="text-xs font-extrabold text-[#122B21] mt-1">™</span>
                </div>

                {!isCafe && (
                  <Link
                    href={footer.ctaHref || "/turf#book-slots"}
                    className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#122B21] shadow-md transition"
                  >
                    <span>{footer.ctaLabel || "Book Your Visit"}</span>
                    {!isHome && <ArrowRight className="h-4 w-4" />}
                  </Link>
                )}
              </div>

              {/* Bottom Row: Compact Email Box (Left) + Big Crisp Center Mascot + Social Icons (Right) */}
              <div className="pt-3 sm:pt-4 grid grid-cols-1 lg:grid-cols-12 items-center gap-4">
                <div className="lg:col-span-4 space-y-1.5 max-w-xs w-full mx-auto lg:mx-0">
                  <div className="text-xs sm:text-sm font-extrabold text-[#122B21]">
                    Club Updates &amp; Match Alerts
                  </div>

                  <form
                    onSubmit={handleSubscribe}
                    className="flex items-center rounded-full bg-[#122B21] p-1 pl-3.5 shadow-inner"
                  >
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder={footer.inputPlaceholder || "WhatsApp number or email"}
                      aria-label="WhatsApp number or email"
                      className="w-full bg-transparent text-xs text-[#F7F4EB] placeholder:text-[#F7F4EB]/50 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      aria-label="Subscribe for club updates"
                      className={`shrink-0 rounded-full bg-[#F5C724] hover:bg-[#ffd644] text-[#122B21] inline-flex items-center justify-center transition cursor-pointer disabled:opacity-50 ${
                        isCafe || isHome ? "px-3.5 py-1.5 text-[11px] font-bold" : "h-8 w-8"
                      }`}
                    >
                      {isCafe || isHome ? (
                        submitting ? "Saving..." : "Join"
                      ) : submitting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </form>

                  {subscribedMsg && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      {!isCafe && <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>{subscribedMsg}</span>
                    </div>
                  )}
                  {errorMsg && (
                    <div className="text-xs font-semibold text-rose-700">{errorMsg}</div>
                  )}

                  <p className="text-[11px] text-[#122B21]/70">
                    {footer.noSpamCaption}
                  </p>
                </div>

                {/* Big Crisp Center Mascot (omitted on visit-only /cafe) */}
                <div className="lg:col-span-4 flex items-center justify-center">
                  {!isCafe && footer.mascotVisible !== false && footer.mascotUrl ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true, amount: "some" }}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="relative flex items-center justify-center"
                    >
                      <img
                        src={footer.mascotUrl}
                        alt="Porunai Sports mascot"
                        className="h-52 sm:h-60 lg:h-64 w-auto object-contain select-none"
                        loading="eager"
                        decoding="sync"
                      />
                    </motion.div>
                  ) : null}
                </div>

                {/* Social & Maps Links (labelled text on /cafe; icons elsewhere) */}
                <div className="lg:col-span-4 flex flex-wrap items-center justify-center lg:justify-end gap-2.5">
                  {(footer.socialLinks || []).map((s) => {
                    if (isCafe) {
                      return (
                        <a
                          key={s.label}
                          href={s.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full border border-[#122B21]/25 bg-white/80 hover:bg-[#F5C724] px-3.5 py-2 text-xs font-semibold text-[#122B21] transition"
                        >
                          {s.label}
                        </a>
                      );
                    }
                    const Icon =
                      s.platform === "instagram"
                        ? Camera
                        : s.platform === "youtube"
                        ? Play
                        : s.platform === "whatsapp"
                        ? MessageCircle
                        : MapPin;
                    return (
                      <a
                        key={s.label}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.label}
                        className="h-10 w-10 rounded-full border border-[#122B21]/20 bg-white/80 hover:bg-[#F5C724] text-[#122B21] inline-flex items-center justify-center transition"
                      >
                        <Icon className="h-4 w-4" />
                      </a>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
