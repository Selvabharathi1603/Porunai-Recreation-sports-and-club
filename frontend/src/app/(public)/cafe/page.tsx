import CafeExperience, {
  CafeHeroData,
  CafeOverviewData,
} from "@/components/client/cafe/CafeExperience";
import { fetchCmsSection } from "@/lib/cms";

const DEFAULT_HERO: CafeHeroData = {
  eyebrow: "Artisan Club Cafe",
  tamilTag: "பொருநை கஃபே",
  title: "Post-Session Refuel & Artisan Coffee.",
  subtitle:
    "From single-origin filter brews and high-protein recovery bowls to team booths and match-day platters.",
};

const DEFAULT_OVERVIEW: CafeOverviewData = {
  heading: "Seating & Platter Experiences",
  subheading:
    "Switch between Table / Booth Booking and Team / Custom Catering Enquiry.",
};

export default async function CafePage() {
  const [hero, overview] = await Promise.all([
    fetchCmsSection("cafe", "hero", DEFAULT_HERO),
    fetchCmsSection("cafe", "overview", DEFAULT_OVERVIEW),
  ]);

  return <CafeExperience hero={hero} overview={overview} />;
}
