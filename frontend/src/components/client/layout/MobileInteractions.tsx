"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import styles from "./MobileInteractions.module.css";

/** Touch feedback, scroll-linked card spotlight, and directional card transitions on mobile. */
export default function MobileInteractions() {
  const pathname = usePathname();
  const progressRef = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".club-public");
    if (!root) return;
    const phone = window.matchMedia("(max-width: 1023px), (hover: none) and (pointer: coarse)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    let allowed = true;
    let intensity = 1;
    let flags: Record<string, unknown> = {};
    let dispose = () => {};

    const configure = () => {
      dispose();
      if (!phone.matches || reduced.matches || !allowed || !Element.prototype.animate) {
        if (progressRef.current) progressRef.current.style.transform = "scaleX(0)";
        setShowTop(false);
        return;
      }
      let live = true;
      let cardCounter = 0;
      let rafId = 0;
      const observed = new WeakSet<HTMLElement>();
      const cards = new WeakSet<HTMLElement>();
      const trackedCards = new Set<HTMLElement>();
      const running = new Set<Animation>();
      const presses = new Map<HTMLElement, Animation>();

      const frame = (element: HTMLElement, keyframes: Keyframe[], duration: number, delay = 0) => {
        const animation = element.animate(keyframes, {
          duration,
          delay,
          easing: "cubic-bezier(.22,1,.36,1)",
          fill: "none",
        });
        running.add(animation);
        animation.finished.then(
          () => {
            running.delete(animation);
            animation.cancel();
          },
          () => running.delete(animation),
        );
        return animation;
      };

      const excluded = (element: HTMLElement) =>
        !!element.closest('[role="dialog"],[aria-modal="true"],nav,[data-mobile-motion="off"]');

      const sectionAllowed = (element: HTMLElement) => {
        if (pathname !== "/") return true;
        const rules = [
          ["#services", "servicesMotion"],
          ["#membership", "membershipMotion"],
          ["#founder", "founderMotion"],
          ["#testimonials", "testimonialsMotion"],
        ];
        for (const [selector, setting] of rules) {
          if (flags[setting] === false && element.closest(selector)) return false;
        }
        return !element.matches("h1") || flags.heroMotion !== false;
      };

      const observer: IntersectionObserver | null =
        typeof IntersectionObserver === "undefined"
          ? null
          : new IntersectionObserver(
              (entries) => {
                const visible = entries.filter((entry) => entry.isIntersecting);
                visible.forEach((entry, index) => {
                  const element = entry.target as HTMLElement;
                  observer?.unobserve(element);
                  if (!live || excluded(element) || !sectionAllowed(element)) return;
                  const style = getComputedStyle(element);
                  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.1) {
                    return;
                  }
                  if (
                    element.getAnimations().some((animation) => animation.playState === "running") ||
                    style.position === "sticky" ||
                    style.position === "fixed" ||
                    (style.translate !== "none" && style.translate !== "0px")
                  ) {
                    return;
                  }

                  const heading = /^H[123]$/.test(element.tagName);
                  const opacity = Number(style.opacity);
                  const stagger = Math.min(index, 4) * 55;

                  if (heading) {
                    const from: Keyframe = { translate: `0 ${12 * intensity}px` };
                    const to: Keyframe = { translate: "0 0" };
                    if (opacity >= 0.98) {
                      from.opacity = 0.6;
                      to.opacity = 1;
                    }
                    frame(element, [from, to], 460, stagger);
                    return;
                  }

                  const seq = cardCounter++;
                  const tilt = (seq % 2 === 0 ? -1.1 : 1.1) * intensity;
                  const from: Keyframe = {
                    translate: `0 ${26 * intensity}px`,
                    scale: `${1 - 0.045 * intensity}`,
                    rotate: `${tilt}deg`,
                  };
                  const to: Keyframe = { translate: "0 0", scale: "1", rotate: "0deg" };
                  if (opacity >= 0.98) {
                    from.opacity = 0.35;
                    to.opacity = 1;
                  }
                  frame(element, [from, to], 480, stagger);

                  const media = element.querySelector<HTMLElement>("img, video");
                  if (media && !media.getAnimations().some((a) => a.playState === "running")) {
                    frame(media, [{ scale: `${1 + 0.06 * intensity}` }, { scale: "1" }], 620, stagger);
                  }
                });
              },
              { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
            );

      const candidates =
        'h1,h2,h3,article,a[class*="card"],a[class*="Card"],button[class*="card"],button[class*="Card"],div[class*="card"],div[class*="Card"],div[class*="tile"],div[class*="Tile"]';

      const observe = (element: HTMLElement) => {
        if (observed.has(element) || excluded(element) || !element.matches(candidates)) return;
        if (!/^H[123]$/.test(element.tagName)) {
          let parent = element.parentElement;
          while (parent && parent !== root) {
            if (parent.tagName === "ARTICLE" || cards.has(parent)) return;
            parent = parent.parentElement;
          }
          cards.add(element);
          trackedCards.add(element);
        }
        observed.add(element);
        observer?.observe(element);
      };

      const scan = (element: HTMLElement) => {
        observe(element);
        element.querySelectorAll<HTMLElement>(candidates).forEach(observe);
      };

      const main = root.querySelector<HTMLElement>("main") || root;
      scan(main);
      const mutations = new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (node instanceof HTMLElement) scan(node);
          }
        }
      });
      mutations.observe(main, { childList: true, subtree: true });

      const syncScroll = () => {
        rafId = 0;
        if (!live) return;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        if (progressRef.current) {
          progressRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }
        setShowTop(window.scrollY > window.innerHeight * 1.15);

        const vh = window.innerHeight;
        const bandTop = vh * 0.24;
        const bandBottom = vh * 0.76;
        let best: HTMLElement | null = null;
        let bestDist = Infinity;
        for (const card of trackedCards) {
          if (!card.isConnected) {
            trackedCards.delete(card);
            continue;
          }
          const rect = card.getBoundingClientRect();
          if (rect.height < 48 || rect.bottom < 0 || rect.top > vh) {
            if (card.hasAttribute("data-mobile-card-active")) card.removeAttribute("data-mobile-card-active");
            continue;
          }
          const center = rect.top + rect.height * 0.5;
          if (center >= bandTop && center <= bandBottom) {
            const dist = Math.abs(center - vh * 0.48);
            if (dist < bestDist) {
              bestDist = dist;
              best = card;
            }
          }
        }
        for (const card of trackedCards) {
          if (card === best) {
            card.setAttribute("data-mobile-card-active", "true");
          } else if (card.hasAttribute("data-mobile-card-active")) {
            card.removeAttribute("data-mobile-card-active");
          }
        }
      };

      const onScroll = () => {
        if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
      };
      syncScroll();
      window.addEventListener("scroll", onScroll, { passive: true });

      const release = () => {
        for (const [element, animation] of presses) {
          animation.cancel();
          if (element.isConnected) {
            frame(element, [{ scale: ".965" }, { scale: "1.012" }, { scale: "1" }], 220);
          }
        }
        presses.clear();
      };
      const down = (event: PointerEvent) => {
        if (event.pointerType === "mouse" || !event.isPrimary || !(event.target instanceof Element)) return;
        const element = event.target.closest<HTMLElement>('button,a[href],[role="button"],article');
        if (!element || !root.contains(element) || excluded(element) || element.matches(":disabled,[aria-disabled=true]")) {
          return;
        }
        release();
        const animation = element.animate([{ scale: "1" }, { scale: ".965" }], {
          duration: 85,
          easing: "ease-out",
          fill: "forwards",
        });
        presses.set(element, animation);
      };
      root.addEventListener("pointerdown", down, { passive: true });
      window.addEventListener("pointerup", release, { passive: true });
      window.addEventListener("pointercancel", release, { passive: true });

      const visibility = () => {
        if (document.hidden) {
          for (const animation of running) animation.cancel();
          for (const animation of presses.values()) animation.cancel();
          presses.clear();
        }
      };
      document.addEventListener("visibilitychange", visibility);

      dispose = () => {
        live = false;
        if (rafId) window.cancelAnimationFrame(rafId);
        observer?.disconnect();
        mutations.disconnect();
        window.removeEventListener("scroll", onScroll);
        root.removeEventListener("pointerdown", down);
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", release);
        document.removeEventListener("visibilitychange", visibility);
        for (const animation of running) animation.cancel();
        for (const animation of presses.values()) animation.cancel();
        for (const card of trackedCards) card.removeAttribute("data-mobile-card-active");
      };
    };

    configure();
    phone.addEventListener("change", configure);
    reduced.addEventListener("change", configure);
    if (pathname === "/") {
      fetch(API_BASE_URL + "/api/cms/global", { cache: "no-store", signal: controller.signal })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (controller.signal.aborted || !data?.sections?.motion_settings) return;
          flags = data.sections.motion_settings;
          allowed = flags.intensity !== "off";
          intensity = flags.intensity === "subtle" ? 0.7 : 1;
          configure();
        })
        .catch(() => {});
    }
    return () => {
      controller.abort();
      dispose();
      phone.removeEventListener("change", configure);
      reduced.removeEventListener("change", configure);
    };
  }, [pathname]);

  return (
    <>
      <div className={styles.progressTrack} aria-hidden="true">
        <div ref={progressRef} className={styles.progressFill} />
      </div>
      <button
        type="button"
        aria-label="Back to top"
        data-visible={showTop}
        className={styles.topPill}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </>
  );
}
