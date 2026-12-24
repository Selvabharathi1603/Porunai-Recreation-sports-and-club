"use client";
import { ManagedImage } from "@/components/shared/ManagedMedia";

import styles from "./Cafe.module.css";

import React, { useEffect, useMemo, useRef } from "react";
import {
  CafeFavourite,
  CafeFavouritesCms,
  CafeItem,
  CafeMotionPreset,
  pickText,
} from "@/types/cafeCms";

interface CafeFavouritesSectionProps {
  data: CafeFavouritesCms;
  favourites: CafeFavourite[];
  menuItems: CafeItem[];
  motionPreset: CafeMotionPreset;
  onSelectFavourite: (fav: CafeFavourite, triggerEl: HTMLButtonElement | null) => void;
  registerCardRef?: (id: string, el: HTMLButtonElement | null) => void;
}

export default function CafeFavouritesSection({
  data,
  favourites,
  menuItems,
  motionPreset,
  onSelectFavourite,
  registerCardRef,
}: CafeFavouritesSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isMotionOn = motionPreset !== "off";
  const isSubtle = motionPreset === "subtle";

  const validMenuIds = useMemo(() => new Set(menuItems.map((it) => it.id)), [menuItems]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !isMotionOn || !favourites.length || !Element.prototype.animate) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose = () => {};
    const setup = () => {
      dispose();
      if (reduced.matches || !("IntersectionObserver" in window)) return;
      const animations = new Set<Animation>();
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const animation = (entry.target as HTMLElement).animate(
            [{ translate: "0 " + (isSubtle ? 8 : 12) + "px", opacity: 0.45 },
             { translate: "0 0", opacity: 1 }],
            { duration: 280, easing: "cubic-bezier(.22,1,.36,1)" }
          );
          animations.add(animation);
          animation.finished.then(() => { animations.delete(animation); animation.cancel(); }, () => animations.delete(animation));
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
      section.querySelectorAll(".cafe-fav-card").forEach(card => observer.observe(card));
      dispose = () => {
        observer.disconnect();
        animations.forEach(animation => animation.cancel());
      };
    };
    setup();
    reduced.addEventListener("change", setup);
    return () => { reduced.removeEventListener("change", setup); dispose(); };
  }, [isMotionOn, isSubtle, favourites.length]);
  if (favourites.length === 0) {
    return null;
  }

  const desktopColsCls =
    favourites.length === 1
      ? "md:grid-cols-1 md:max-w-md"
      : favourites.length === 2
      ? "md:grid-cols-2"
      : favourites.length === 3
      ? "md:grid-cols-3"
      : "md:grid-cols-2 lg:grid-cols-4";

  return (
    <section
      id="favourites"
      ref={sectionRef}
      tabIndex={-1}
      className="bg-[#0B1B14] text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-white/10 focus:outline-none"
    >
      <div className="mx-auto max-w-[1200px] space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-white">
            {data.heading}
          </h2>
          {data.subheading && (
            <p className="text-base leading-relaxed text-white/80">{data.subheading}</p>
          )}
        </div>

        {/* Horizontal swipe on phones with visible next card edge; responsive columns on desktop */}
        <div
          className={`flex md:grid gap-4 overflow-x-auto md:overflow-visible pb-2 md:pb-0 snap-x snap-mandatory ${desktopColsCls}`}
        >
          {favourites.map((fav) => {
            const hasValidLink =
              (fav.combo_item_id && validMenuIds.has(fav.combo_item_id)) ||
              (fav.linked_item_ids || []).some((id) => validMenuIds.has(id));
            const linkText = pickText(fav.action_label_en, data.actionLabel) || "See on menu";

            return (
              <article
                key={fav.id}
                className={`${styles.favourite} cafe-fav-card shrink-0 w-[78%] sm:w-[48%] md:w-auto snap-start flex flex-col rounded-2xl border border-white/12 bg-[#122B21]/75 overflow-hidden`}
              >
                {fav.image_url && (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#0B1B14]">
                    <ManagedImage
                      src={fav.image_url}
                      alt={fav.alt_text_en || fav.title_en}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="flex-1 flex flex-col justify-between p-4 sm:p-5 gap-3">
                  <div className="space-y-1.5">
                    <h3 className="font-editorial text-xl font-semibold text-white leading-snug">
                      {fav.title_en}
                    </h3>
                    {fav.caption_en && (
                      <p className="text-sm text-white/80 leading-relaxed">{fav.caption_en}</p>
                    )}
                  </div>

                  {hasValidLink && (
                    <div>
                      <button
                        ref={(el) => registerCardRef?.(fav.id, el)}
                        type="button"
                        onClick={(e) => onSelectFavourite(fav, e.currentTarget)}
                        className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[#F5C724] hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C724]"
                      >
                        {linkText}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
