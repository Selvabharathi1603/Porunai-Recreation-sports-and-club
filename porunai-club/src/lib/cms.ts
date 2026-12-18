export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export interface CmsSectionData {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  badge?: string;
  description?: string;
  ctaLabel?: string;
  items?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

/**
 * Fetches CMS content for a pageKey and section ("overview" | "hero")
 * from the backend PostgreSQL CMS API, falling back gracefully to defaults.
 */
export async function fetchCmsSection<T extends object>(
  pageKey: string,
  section: "overview" | "hero",
  fallback: T
): Promise<T> {
  "use cache";
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);

    const res = await fetch(
      `${API_BASE_URL}/api/cms/${encodeURIComponent(pageKey)}/${section}`,
      {
        signal: controller.signal,
        next: { revalidate: 60 },
      }
    );
    clearTimeout(timeout);

    if (!res.ok) return fallback;
    const json = await res.json();
    const data = json?.data ?? json;
    if (!data || typeof data !== "object") return fallback;

    return {
      ...fallback,
      ...data,
    };
  } catch {
    return fallback;
  }
}
