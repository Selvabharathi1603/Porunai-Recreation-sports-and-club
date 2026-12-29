"use client";

import PoolHero from "@/components/client/pool/PoolHero";
import { ManagedImage } from "@/components/shared/ManagedMedia";

type Item = { id: string; title?: string; displayName?: string; name?: string; desc?: string; explanation?: string; tagline?: string; role?: string; exp?: string; fee?: string; ages?: string; days?: string; times?: string; image?: string; photo?: string; alt?: string; visible?: boolean };
interface Snapshot {
  heroData: React.ComponentProps<typeof PoolHero>;
  maintenanceList: Item[]; trustFeatures: Item[]; programmes: Item[]; coaches: Item[];
  trustMedia: { heading: string; tamilHeading: string };
  bookingCms: { heading: string };
  helpMeChoose: { heading: string; buttonLabel: string };
  finalCta: { heading: string; desc: string; primaryLabel: string; secondaryLabel: string };
  visibility: Record<string, boolean>;
}

/** Focused content preview for the pool's section editor, with no booking actions. */
export default function PoolDraftPreview({ data, section = "hero" }: { data: unknown; section?: string }) {
  const s = data as Snapshot;
  if (s.visibility[section] === false) return <p className="p-12 text-white/80">This section is hidden on the website.</p>;
  if (section === "hero") return <PoolHero {...s.heroData} />;
  const groups: Record<string, { title: string; items?: Item[] }> = {
    cleaning: { title: "How we keep your water clean", items: s.maintenanceList },
    trust: { title: s.trustMedia.heading, items: s.trustFeatures },
    academy: { title: "Find your swimming programme", items: s.programmes },
    coaches: { title: "Meet your coaches", items: s.coaches },
    booking: { title: s.bookingCms.heading },
    helpMeChoose: { title: s.helpMeChoose.heading },
    finalCta: { title: s.finalCta.heading },
    visibility: { title: "Page sections", items: Object.entries(s.visibility).filter(([, visible]) => visible).map(([id]) => ({ id, title: id })) },
  };
  const group = groups[section] || groups.cleaning;
  return <section className="min-h-screen bg-[#122B21] text-white px-[6vw] py-20 space-y-10">
    <h2 className="text-4xl md:text-5xl font-bold text-[#F5C724]">{group.title}</h2>
    {section === "finalCta" && <><p className="text-xl">{s.finalCta.desc}</p><div className="flex gap-4"><span className="px-6 py-3 rounded-full bg-[#F5C724] text-[#122B21]">{s.finalCta.primaryLabel}</span><span className="px-6 py-3 rounded-full border border-white/30">{s.finalCta.secondaryLabel}</span></div></>}
    {section === "helpMeChoose" && <span className="inline-block px-6 py-3 rounded-full bg-[#F5C724] text-[#122B21]">{s.helpMeChoose.buttonLabel}</span>}
    <div className="grid md:grid-cols-2 gap-7">{group.items?.filter(item => item.visible !== false).map(item => <article key={item.id} className="overflow-hidden rounded-2xl border border-white/20 bg-white/5">
      {(item.image || item.photo) && <ManagedImage src={item.image || item.photo || ""} width={640} height={360} alt={item.alt || item.title || item.name || ""} className="w-full aspect-video object-cover" />}
      <div className="p-7 space-y-3"><h3 className="text-2xl font-bold">{item.title || item.displayName || item.name}</h3>
        {[item.desc, item.explanation, item.tagline, item.role, item.exp, item.fee, item.ages, item.days, item.times].filter(Boolean).map((text, i) => <p key={i} className="text-lg text-white/80">{text}</p>)}</div>
    </article>)}</div>
  </section>;
}
