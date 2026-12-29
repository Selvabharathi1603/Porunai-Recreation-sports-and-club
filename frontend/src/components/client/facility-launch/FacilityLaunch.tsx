"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { API_BASE_URL } from "@/lib/api";
import styles from "./FacilityLaunch.module.css";

export type LaunchStatus = Record<string, "LIVE" | "COMING_SOON">;
export const DEFAULT_LAUNCH: LaunchStatus = { banquet: "COMING_SOON", cafe: "COMING_SOON", coworking: "COMING_SOON" };
const LaunchContext = createContext(DEFAULT_LAUNCH);
const BOW_SRC = "/facility-launch/gift-bow.png";
function ComingSoonLabel() {
  return <>Coming Soon</>;
}
export function useComingSoon(slug: string | string[]) {
  const status = useContext(LaunchContext);
  return (Array.isArray(slug) ? slug : [slug]).some(key => status[key === "cowork" ? "coworking" : key] === "COMING_SOON");
}
export function FacilityAction({ facility, children, disabled, preserveContent = false, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { facility: string | string[]; preserveContent?: boolean }) {
  const soon = useComingSoon(facility);
  return <button {...props} disabled={soon || disabled} data-launch-disabled={soon || undefined}>
    {soon && !preserveContent ? <ComingSoonLabel /> : children}
  </button>;
}
export function FacilityVisitLink({ facility, children, ...props }: React.ComponentProps<typeof Link> & { facility: string }) {
  return useComingSoon(facility) ? <span className={props.className} aria-disabled="true"><ComingSoonLabel /></span> : <Link {...props}>{children}</Link>;
}
export function FacilityActionLabel({ facility, children }: { facility: string; children: React.ReactNode }) {
  return useComingSoon(facility) ? <ComingSoonLabel /> : <>{children}</>;
}
export function LaunchBadge({ facility }: { facility: string }) {
  return useComingSoon(facility) ? <span className={styles.badge}>Coming Soon</span> : null;
}
export function ComingSoonRibbon() {
  return <div className={styles.ribbon} role="status" aria-label="Coming soon">
    <span className={styles.tail}><span>Coming</span></span>
    {/* This bow retains its proportions while the two tails stretch to the viewport edges. */}
    <span className={styles.bowFrame}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.bow} src={BOW_SRC} alt="" width="1207" height="1303" />
    </span>
    <span className={`${styles.tail} ${styles.right}`}><span>Soon</span></span>
  </div>;
}
export default function FacilityLaunchProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [status, setStatus] = useState(DEFAULT_LAUNCH);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const controller = new AbortController();
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch(`${API_BASE_URL}/api/facility-launch`, { cache: "no-store", signal: controller.signal });
        if (!r.ok) return;
        const data = await r.json();
        setStatus(Object.fromEntries(Object.keys(DEFAULT_LAUNCH).map(key => [key, data[key] === "LIVE" ? "LIVE" : "COMING_SOON"])));
      } catch { /* Keep the last known status when disconnected. */ }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    window.addEventListener("focus", refresh);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);
  const facility = /^\/banquet(?:-hall)?\/?$/.test(pathname) ? "banquet"
    : /^\/cafe\/?$/.test(pathname) ? "cafe" : /^\/cowork(?:ing)?\/?$/.test(pathname) ? "coworking" : "";
  return <LaunchContext.Provider value={status}>
    {children}
    {mounted && status[facility] === "COMING_SOON" && createPortal(<ComingSoonRibbon />, document.body)}
  </LaunchContext.Provider>;
}
