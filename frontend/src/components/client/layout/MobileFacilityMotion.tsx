"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** One-time phone/tablet section heading & reveal choreography across all public pages. */
export default function MobileFacilityMotion() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/tv") ||
        !Element.prototype.animate || !("IntersectionObserver" in window)) return;
    const media = window.matchMedia("(max-width: 1023px) and (prefers-reduced-motion: no-preference)");
    let dispose = () => {};
    const setup = () => {
      dispose();
      if (!media.matches) return;
      const seen = new WeakSet<Element>();
      const active = new Set<Animation>();
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          observer.unobserve(target);
          if (target.contains(document.activeElement)) continue;
          const style = getComputedStyle(target);
          if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.1) continue;
          const section = target.closest("section");
          const sections = Array.from(document.querySelectorAll("main section"));
          const variant = Math.max(0, sections.indexOf(section as HTMLElement)) % 4;
          const isHeading = target.tagName === "H2";
          const from: Keyframe = isHeading
            ? { clipPath: "inset(0 0 100% 0)", translate: "0 16px", opacity: 0.35 }
            : variant === 0
              ? { translate: "0 20px", opacity: 0.4 }
              : variant === 1
                ? { translate: "-14px 10px", opacity: 0.4 }
                : variant === 2
                  ? { translate: "0 14px", scale: "0.96", opacity: 0.4 }
                  : { translate: "14px 10px", opacity: 0.4 };
          const to: Keyframe = isHeading
            ? { clipPath: "inset(0 0 0% 0)", translate: "0 0", opacity: 1 }
            : { translate: "0 0", scale: "1", opacity: 1 };
          const animation = target.animate([from, to], {
            duration: isHeading ? 540 : target.hasAttribute("data-phone-reveal") ? 460 : 500,
            easing: "cubic-bezier(.22,1,.36,1)",
          });
          active.add(animation);
          animation.finished.then(() => { active.delete(animation); animation.cancel(); }, () => active.delete(animation));
        }
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      const scan = () => {
        document.querySelectorAll<HTMLElement>("main section h2, main [data-phone-reveal]").forEach(target => {
          if (seen.has(target) || target.closest('[role="dialog"],[data-mobile-motion="off"]')) return;
          seen.add(target); observer.observe(target);
        });
      };
      scan();
      const updates = new MutationObserver(scan);
      const main = document.querySelector("main");
      if (main) updates.observe(main, { childList: true, subtree: true });
      dispose = () => { observer.disconnect(); updates.disconnect(); active.forEach(a => a.cancel()); active.clear(); };
    };
    setup(); media.addEventListener("change", setup);
    return () => { media.removeEventListener("change", setup); dispose(); };
  }, [pathname]);
  return null;
}
