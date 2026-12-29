"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** One-time phone/tablet reveals, separate from the existing desktop timelines. */
export default function MobileFacilityMotion() {
  const pathname = usePathname();
  useEffect(() => {
    if (!/^\/(cafe|banquet(?:-hall)?|cowork(?:ing)?)\/?$/.test(pathname) ||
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
          const section = target.closest("section");
          const sections = Array.from(document.querySelectorAll("main section"));
          const variant = Math.max(0, sections.indexOf(section as HTMLElement)) % 4;
          const from: Keyframe = variant === 0 ? { translate: "0 18px" }
            : variant === 1 ? { translate: "-12px 8px" }
              : variant === 2 ? { translate: "0 10px", scale: "0.97" }
                : { translate: "12px 8px" };
          const animation = target.animate([from, { translate: "0 0", scale: "1" }], {
            duration: target.hasAttribute("data-phone-reveal") ? 440 : 520,
            easing: "cubic-bezier(.22,1,.36,1)",
          });
          active.add(animation);
          animation.finished.then(() => { active.delete(animation); animation.cancel(); }, () => active.delete(animation));
        }
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      const scan = () => {
        document.querySelectorAll<HTMLElement>("main section h2, main [data-phone-reveal]").forEach(target => {
          if (seen.has(target) || target.closest('[role="dialog"]')) return;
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
