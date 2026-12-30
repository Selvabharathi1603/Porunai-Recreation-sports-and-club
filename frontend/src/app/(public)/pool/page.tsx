import PoolExperience, {
  PoolHeroData,
  PoolOverviewData,
} from "@/components/client/pool/PoolExperience";
import { fetchCmsSection } from "@/lib/cms";

export const dynamic = "force-dynamic";

const DEFAULT_HERO: PoolHeroData = {
  eyebrow: "25m 6-Lane Swimming Pool",
  tamilTag: "உப்பு நீர் நீச்சல் குளம்",
  title: "Zero-Harsh-Chlorine Lap Swimming.",
  subtitle:
    "Swim in skin-gentle, UV-sanitized with live telemetry monitoring, dedicated pace lanes, and NIS-certified coaching.",
};

const DEFAULT_OVERVIEW: PoolOverviewData = {
  heading: "Book Lap Swimming Session",
  subheading:
    "Select your lane pace, morning or evening session, and swimmer count.",
};

export default async function PoolPage() {
  const [hero, overview] = await Promise.all([
    fetchCmsSection("pool", "hero", DEFAULT_HERO),
    fetchCmsSection("pool", "overview", DEFAULT_OVERVIEW),
  ]);

  return <PoolExperience hero={hero} overview={overview} />;
}
