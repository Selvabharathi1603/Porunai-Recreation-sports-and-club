/**
 * Central API configuration & helper for all frontend -> backend requests.
 * Change API_BASE_URL or default headers/error handling here in one place.
 */
const configuredApi = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
const localApi = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i.test(configuredApi);
export const API_BASE_URL = process.env.NODE_ENV === "production"
  ? (localApi ? "" : configuredApi)
  : (configuredApi || "http://localhost:4000");
export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export function getServerApiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (typeof window !== "undefined") return `${API_BASE_URL}${normalized}`;
  const base =
    API_BASE_URL ||
    (process.env.BACKEND_URL || "").trim().replace(/\/+$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:4000");
  return `${base}${normalized}`;
}

export async function apiFetch<T = unknown>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(apiUrl(path), init);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `API error ${res.status} on ${path}`);
  }
  return (await res.json()) as T;
}
