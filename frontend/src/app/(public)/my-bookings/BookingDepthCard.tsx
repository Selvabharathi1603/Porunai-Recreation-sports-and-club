"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { getGsap } from "@/lib/gsap";
import styles from "./MyBookings.module.css";

type Category = "upcoming" | "past" | "cancelled";

const lightColors: Record<Category, string> = {
  upcoming: "245, 199, 36",
  past: "172, 207, 195",
  cancelled: "201, 133, 120",
};

export default function BookingDepthCard({
  category,
  className,
  children,
}: {
  category: Category;
  className: string;
  children: ReactNode;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const surface = surfaceRef.current;
    const tilt = tiltRef.current;
    const canvas = canvasRef.current;
    if (!frame || !surface || !tilt || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { gsap } = getGsap();
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      let width = 0;
      let height = 0;
      let progress = 0;
      let phase = 0;
      let hovering = false;
      const light = { x: 0, y: 0, strength: 0 };
      const rgb = lightColors[category];
      const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const rotateX = gsap.quickTo(tilt, "rotationX", { duration: 0.4, ease: "power2.out" });
      const rotateY = gsap.quickTo(tilt, "rotationY", { duration: 0.4, ease: "power2.out" });
      const moveX = gsap.quickTo(light, "x", { duration: 0.25, ease: "power2.out" });
      const moveY = gsap.quickTo(light, "y", { duration: 0.25, ease: "power2.out" });
      const strength = gsap.quickTo(light, "strength", { duration: 0.25, ease: "power2.out" });

      function drawLight() {
        if (!ctx || width < 4 || height < 4) return;
        ctx.clearRect(0, 0, width, height);
        const radius = Math.min(24, width / 2, height / 2);
        const edge = new Path2D();
        const l = 1.5, t = 1.5, r = width - 1.5, b = height - 1.5;
        edge.moveTo(l + radius, t);
        edge.lineTo(r - radius, t);
        edge.quadraticCurveTo(r, t, r, t + radius);
        edge.lineTo(r, b - radius);
        edge.quadraticCurveTo(r, b, r - radius, b);
        edge.lineTo(l + radius, b);
        edge.quadraticCurveTo(l, b, l, b - radius);
        edge.lineTo(l, t + radius);
        edge.quadraticCurveTo(l, t, l + radius, t);
        edge.closePath();

        if (light.strength > 0.01) {
          ctx.save();
          ctx.clip(edge);
          const glow = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, 180);
          glow.addColorStop(0, `rgba(${rgb}, ${0.12 * light.strength})`);
          glow.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        }

        const shine = ctx.createLinearGradient(0, 0, width, height);
        shine.addColorStop(0, `rgba(${rgb}, 0.04)`);
        shine.addColorStop(0.45, `rgba(${rgb}, 0.85)`);
        shine.addColorStop(0.6, `rgba(${rgb}, 0.22)`);
        shine.addColorStop(1, `rgba(${rgb}, 0.05)`);
        ctx.save();
        ctx.strokeStyle = shine;
        ctx.lineWidth = 1.6;
        ctx.shadowColor = `rgba(${rgb}, 0.65)`;
        ctx.shadowBlur = 4 + light.strength * 8;
        const perimeter = 2 * (width + height);
        ctx.setLineDash([perimeter * 0.32, perimeter * 0.68]);
        ctx.lineDashOffset = -(phase + progress * perimeter);
        ctx.stroke(edge);
        ctx.restore();
      }

      function resize() {
        if (!surface || !canvas || !ctx) return;
        width = surface.clientWidth;
        height = surface.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawLight();
      }

      function tick(_time: number, deltaTime: number) {
        if (hovering) phase = (phase + deltaTime * 0.075) % (2 * (width + height));
        drawLight();
        if (!hovering && light.strength < 0.01) {
          gsap.ticker.remove(tick);
          light.strength = 0;
          drawLight();
        }
      }

      function move(event: PointerEvent) {
        if (!surface || event.pointerType !== "mouse") return;
        const rect = surface.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        moveX(x * width);
        moveY(y * height);
        rotateX((0.5 - y) * 5);
        rotateY((x - 0.5) * 7);
      }

      function enter(event: PointerEvent) {
        if (event.pointerType !== "mouse") return;
        hovering = true;
        strength(1);
        gsap.ticker.remove(tick);
        gsap.ticker.add(tick);
        move(event);
      }

      function leave() {
        hovering = false;
        strength(0);
        rotateX(0);
        rotateY(0);
      }

      const observer = new ResizeObserver(resize);
      observer.observe(surface);
      resize();
      gsap.fromTo(surface,
        { y: category === "upcoming" ? 22 : category === "past" ? 10 : 14,
          x: category === "past" ? -16 : 0,
          scale: category === "cancelled" ? 0.98 : 0.99,
          rotationX: 4, opacity: 0.8 },
        { x: 0, y: 0, scale: 1, rotationX: 0, opacity: 1, ease: "none",
          scrollTrigger: {
            trigger: frame, start: "top 98%", end: "top 62%", scrub: 0.65,
            onUpdate: (self) => { progress = self.progress; drawLight(); },
          },
        }
      );
      if (canHover) {
        frame.addEventListener("pointerenter", enter);
        frame.addEventListener("pointermove", move);
        frame.addEventListener("pointerleave", leave);
        frame.addEventListener("pointercancel", leave);
      }
      return () => {
        observer.disconnect();
        gsap.ticker.remove(tick);
        frame.removeEventListener("pointerenter", enter);
        frame.removeEventListener("pointermove", move);
        frame.removeEventListener("pointerleave", leave);
        frame.removeEventListener("pointercancel", leave);
        rotateX.tween.kill();
        rotateY.tween.kill();
        moveX.tween.kill();
        moveY.tween.kill();
        strength.tween.kill();
        ctx.clearRect(0, 0, width, height);
      };
    });
    return () => media.revert();
  }, [category]);

  return (
    <div ref={frameRef} className={styles.depthFrame}>
      <div ref={surfaceRef} className={styles.depthScroll}>
        <div ref={tiltRef} className={styles.depthTilt}>
          <div className={className}>
            {children}
            <canvas ref={canvasRef} className={styles.edgeCanvas} aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
