import ClubTvBoard from "@/components/tv/ClubTvBoard";

export default async function TvPage({ searchParams }: { searchParams: Promise<{ source?: string }> }) {
  const params = await searchParams;
  return <ClubTvBoard availabilityView={params.source === "availability"} />;
}
