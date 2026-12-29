"use client";
import type { Ref } from "react";
import { ManagedImage, ManagedSurface } from "@/components/shared/ManagedMedia";
import type { BookNowSnapshot } from "@/types/bookNow";
import styles from "./Planner.module.css";

export default function BookNowHero({ hero, servicesAvailable = true, onSingle, onCombo, heroRef, heroBgRef, heroH1Ref }: {
 hero: NonNullable<BookNowSnapshot["sections"]["hero"]>; servicesAvailable?: boolean;
 onSingle?: () => void; onCombo?: () => void; heroRef?: Ref<HTMLElement>; heroBgRef?: Ref<HTMLDivElement>; heroH1Ref?: Ref<HTMLHeadingElement>;
}) {
 return (
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-[#122B21] pt-[96px] pb-12 sm:pb-14 border-b border-white/10"
      >
        {hero.heroImageUrl && (
          <div ref={heroBgRef} className="pointer-events-none absolute -top-4 -bottom-4 inset-x-0">
            <ManagedImage
              src={hero.heroImageUrl}
              alt="Porunai Sports Club sunrise"
              style={{ objectPosition: `${hero.focalX ?? 65}% ${hero.focalY ?? 60}%` }}
              className="h-full w-full object-cover opacity-85"
            />
            <ManagedSurface as="div"
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(18,43,33,0.88) 0%, rgba(18,43,33,0.68) 45%, rgba(18,43,33,0.25) 100%)",
              }}
            />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-5">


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
                onClick={onSingle}
                className={styles.cta+" rounded-full bg-[#F5C724] hover:bg-[#fed93c] px-6 py-3 min-h-[46px] text-sm font-bold text-[#122B21] shadow-lg cursor-pointer"}
              >
                {hero.singleCtaEn || "Single Service"}<span aria-hidden="true" className={styles.direction}/>
              </button>
              {servicesAvailable && <button
                type="button"
                onClick={onCombo}
                className={styles.cta+" rounded-full border border-[#F5C724]/60 bg-[#0B1B14]/70 hover:bg-[#17362A] px-6 py-3 min-h-[46px] text-sm font-semibold text-white cursor-pointer"}
              >
                {hero.comboCtaEn || "Combo Experiences"}<span aria-hidden="true" className={styles.direction}/>
              </button>}
            </div>
          </div>
        </div>
      </section>

 );
}
