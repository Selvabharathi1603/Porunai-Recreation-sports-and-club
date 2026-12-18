"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import EditorialHeading from "@/components/coworking/EditorialHeading";
import { BanquetPackageItem, BanquetPackagesData } from "./banquetTypes";

gsap.registerPlugin(ScrollTrigger);

interface BanquetPackagesSectionProps {
  data: BanquetPackagesData;
  selectedPackage: string;
  onSelectPackage: (pkg: BanquetPackageItem) => void;
}

function getFrontSvg(pkg: BanquetPackageItem): string {
  if (pkg.frontSvgUrl) return pkg.frontSvgUrl;
  if (pkg.envelopePreset === "grand") return "/banquet/04-packages/grand-front.svg";
  if (pkg.envelopePreset === "corporate") return "/banquet/04-packages/corporate-front.svg";
  return "/banquet/04-packages/intimate-front.svg";
}

export default function BanquetPackagesSection({
  data,
  selectedPackage,
  onSelectPackage,
}: BanquetPackagesSectionProps) {
  const packages = useMemo(
    () =>
      (data.items || [])
        .filter((p) => p.isVisible !== false)
        .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)),
    [data.items]
  );

  const sectionRef = useRef<HTMLElement>(null);
  const [openId, setOpenId] = useState<string>(packages[0]?.id || "");
  const [userClicked, setUserClicked] = useState(false);

  // Scroll-driven sequential envelope opening (one by one as user scrolls)
  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec || packages.length === 0) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const st = ScrollTrigger.create({
        trigger: sec,
        start: "top 65%",
        end: "bottom 35%",
        scrub: 0.4,
        onUpdate: (self) => {
          if (userClicked) return;
          const idx = Math.min(
            packages.length - 1,
            Math.max(0, Math.floor(self.progress * packages.length * 0.999))
          );
          const targetId = packages[idx]?.id || "";
          setOpenId((prev) => (prev === targetId ? prev : targetId));
        },
      });
      return () => st.kill();
    });

    return () => mm.revert();
  }, [packages, userClicked]);

  const activePkg = useMemo(
    () => packages.find((p) => p.id === openId) || packages[0] || null,
    [packages, openId]
  );

  if (packages.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      id="banquet-packages"
      aria-label="Celebration Packages"
      className="bg-[#122B21] text-white py-16 sm:py-24 lg:py-28 px-4 sm:px-8 border-t border-white/10"
    >
      <div className="mx-auto max-w-7xl space-y-12">
        <EditorialHeading
          align="center"
          prefix={data.heading || "An Invitation"}
          highlight={data.highlightedText || "To Celebrate."}
          subtitle={data.description}
          headingClassName="font-[var(--font-display)] text-[clamp(34px,5vw,76px)]"
        />

        {/* Three Equal-Sized Layered Sealed Envelopes (720×480 / 3:2) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-7 pt-6">
          {packages.map((pkg) => {
            const isOpen = openId === pkg.id;
            const isChosen = selectedPackage === pkg.name;
            const frontSvg = getFrontSvg(pkg);
            const hasPrice = pkg.priceVisible !== false && Number(pkg.startingPrice ?? 0) > 0;

            return (
              <div key={pkg.id} className="flex flex-col items-center space-y-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-label={`${isOpen ? "Close" : "Open"} ${pkg.name} invitation envelope`}
                  onClick={() => {
                    setUserClicked(true);
                    setOpenId((cur) => (cur === pkg.id ? "" : pkg.id));
                  }}
                  className="group relative w-full max-w-[380px] aspect-[3/2] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C724] transition-transform duration-300 hover:-translate-y-1"
                  style={{ perspective: "1200px" }}
                >
                  {/* Layer 01: Envelope Back */}
                  <img
                    src="/banquet/04-packages/back.svg"
                    alt=""
                    className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_22px_45px_rgba(7,19,14,0.65)]"
                  />

                  {/* Layer 02: White Invitation Insert */}
                  <div
                    style={{
                      transform: isOpen ? "translateY(-24%)" : "translateY(4%)",
                      zIndex: isOpen ? 25 : 10,
                      transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                    className="absolute inset-x-[6%] top-[6%] bottom-[10%] rounded-lg overflow-hidden shadow-xl"
                  >
                    <img
                      src="/banquet/04-packages/insert.svg"
                      alt=""
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-[#122B21]">
                      <p className="font-[var(--font-display)] text-lg sm:text-xl font-bold leading-tight">
                        {pkg.name}
                      </p>
                      {pkg.guestCapacity ? (
                        <p className="text-[11px] font-semibold text-[#122B21]/75 mt-1">
                          {pkg.guestCapacity}
                        </p>
                      ) : null}
                      {hasPrice ? (
                        <p className="text-sm font-extrabold text-[#122B21] mt-1.5 tabular-nums">
                          From ₹{Number(pkg.startingPrice).toLocaleString("en-IN")}
                        </p>
                      ) : (
                        <p className="text-xs font-bold text-[#122B21]/80 mt-1.5">
                          Request a Quote
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Layer 03: Envelope Front Pocket */}
                  <img
                    src={frontSvg}
                    alt=""
                    style={{ zIndex: 30 }}
                    className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />

                  {/* Layer 04: Triangular Opening Flap */}
                  <div
                    style={{
                      transformOrigin: "top center",
                      transform: isOpen ? "rotateX(175deg)" : "rotateX(0deg)",
                      zIndex: isOpen ? 5 : 35,
                      transition:
                        "transform 560ms cubic-bezier(0.22, 1, 0.36, 1), z-index 0ms linear 220ms",
                    }}
                    className="absolute inset-x-0 top-0 h-[55%] pointer-events-none"
                  >
                    <img
                      src="/banquet/04-packages/flap.svg"
                      alt=""
                      className="h-full w-full object-contain object-top"
                    />
                  </div>

                  {/* Layer 05: Golden Goat Crest Seal */}
                  <img
                    src="/banquet/04-packages/seal.svg"
                    alt=""
                    style={{
                      zIndex: 40,
                      opacity: isOpen ? 0 : 1,
                      transform: isOpen
                        ? "translate(-50%, -65%) scale(0.85)"
                        : "translate(-50%, -50%) scale(1)",
                      transition: "opacity 220ms ease, transform 240ms ease",
                    }}
                    className="pointer-events-none absolute left-1/2 top-[52%] h-14 w-14 sm:h-16 sm:w-16 object-contain drop-shadow-lg group-hover:scale-105"
                  />
                </button>

                <div className="text-center space-y-1">
                  <h3 className="font-[var(--font-display)] text-2xl font-bold text-white">
                    {pkg.name}
                  </h3>
                  <p className="text-xs text-white/75">{pkg.subtitle}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setUserClicked(true);
                      setOpenId((cur) => (cur === pkg.id ? "" : pkg.id));
                    }}
                    className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                      isOpen || isChosen
                        ? "border-[#F5C724] bg-[#F5C724] text-[#122B21]"
                        : "border-white/20 bg-[#0B1B14]/70 text-[#F5C724] hover:border-[#F5C724]"
                    }`}
                  >
                    <span>{isOpen ? "Close Invitation" : "Open Invitation"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Connected Expandable Package Details Panel */}
        {activePkg ? (
          <div className="mx-auto max-w-4xl rounded-3xl border border-[#F5C724]/45 bg-[#0B1B14]/90 backdrop-blur-xl p-6 sm:p-9 shadow-[0_28px_70px_rgba(7,19,14,0.65)] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <h3 className="font-[var(--font-display)] text-3xl sm:text-4xl font-bold text-white">
                  {activePkg.name}
                </h3>
                <p className="text-sm text-white/80 mt-1">{activePkg.description}</p>
              </div>
              <div className="sm:text-right shrink-0">
                {activePkg.priceVisible !== false && Number(activePkg.startingPrice ?? 0) > 0 ? (
                  <>
                    <p className="text-2xl sm:text-3xl font-extrabold text-[#F5C724] tabular-nums">
                      ₹{Number(activePkg.startingPrice).toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-white/70">
                      {activePkg.duration || "Starting package"}
                    </p>
                  </>
                ) : (
                  <span className="inline-block rounded-full border border-[#F5C724]/45 px-4 py-1.5 text-xs font-bold text-[#F5C724]">
                    Request a Quote
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(activePkg.inclusions || []).map((inc, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-sm text-white/85">
                  <CheckCircle2 className="h-4 w-4 text-[#F5C724] shrink-0 mt-0.5" />
                  <span>{inc}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
              <div className="text-xs text-white/75 space-x-4">
                {activePkg.guestCapacity ? <span>Capacity: {activePkg.guestCapacity}</span> : null}
                {activePkg.duration ? <span>Duration: {activePkg.duration}</span> : null}
              </div>

              <button
                type="button"
                onClick={() => onSelectPackage(activePkg)}
                className="group inline-flex items-center gap-2 rounded-full bg-[#F5C724] px-6 py-3 text-sm font-extrabold text-[#122B21] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FED93C] hover:shadow-[0_12px_30px_rgba(245,199,36,0.35)] active:scale-[0.98] cursor-pointer"
              >
                <span>Select &amp; Enquire on WhatsApp</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
