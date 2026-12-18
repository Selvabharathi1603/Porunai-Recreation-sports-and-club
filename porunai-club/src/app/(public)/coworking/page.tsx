import CoworkingExperience from "@/components/coworking/CoworkingExperience";
import { CoworkingBundle } from "@/components/coworking/coworkingTypes";
import { API_BASE_URL } from "@/lib/cms";

async function fetchInitialCoworkingBundle(): Promise<CoworkingBundle | null> {
  "use cache";
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${API_BASE_URL}/api/cms/coworking`, {
      signal: controller.signal,
      next: { revalidate: 15 },
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return (await res.json()) as CoworkingBundle;
  } catch {
    return null;
  }
}

export default async function CoworkingPage() {
  const initialBundle = await fetchInitialCoworkingBundle();
  return <CoworkingExperience initialBundle={initialBundle} />;
}
