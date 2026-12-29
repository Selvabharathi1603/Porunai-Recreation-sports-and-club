"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type * as Three from "three";
import styles from "./login.module.css";

const services = [
  { name: "Sports Turf", image: "/admin-login/turf.webp" },
  { name: "Swimming Pool", image: "/admin-login/pool.webp" },
  { name: "Banquet Hall", image: "/admin-login/banquet.webp" },
  { name: "Café", image: "/admin-login/cafe.webp" },
  { name: "Co-working Space", image: "/admin-login/coworking.webp" },
];

export default function ServiceScene({ reducedMotion }: { reducedMotion: boolean }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let cancelled = false;
    let renderer: Three.WebGLRenderer | undefined;
    let frame = 0;
    let resize: ResizeObserver | undefined;
    let cleanup = () => {};
    const textures: Three.Texture[] = [];

    async function start() {
      try {
        const THREE = await import("three");
        if (cancelled || !element) return;
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        const canvas = renderer.domElement;
        canvas.className = styles.canvas;
        canvas.setAttribute("aria-hidden", "true");
        element.appendChild(canvas);
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 0.1, 100);
        camera.position.z = 10;
        const geometry = new THREE.PlaneGeometry(1, 1);
        const loader = new THREE.TextureLoader();
        const loaded = await Promise.all(services.map(service => new Promise<Three.Texture>((resolve, reject) => {
          loader.load(service.image, texture => {
            if (cancelled) { texture.dispose(); resolve(texture); return; }
            texture.colorSpace = THREE.SRGBColorSpace;
            textures.push(texture);
            resolve(texture);
          }, undefined, reject);
        })));
        if (cancelled) return;

        type Tile = { mesh: Three.Mesh<Three.PlaneGeometry, Three.MeshBasicMaterial>; map: Three.Texture; hover: number };
        let tiles: Tile[] = [];
        let width = 1, height = 1, cols = 5, rows = 3;
        let hovered = -1, pointerX = 0, pointerY = 0;
        let revealStart: number | null = null;
        const clearTiles = () => {
          for (const tile of tiles) { scene.remove(tile.mesh); tile.mesh.material.dispose(); tile.map.dispose(); }
          tiles = [];
        };
        const render = (now: number) => {
          frame = 0;
          if (cancelled || !renderer) return;
          let moving = false;
          const tw = width / cols, th = height / rows;
          for (let index = 0; index < tiles.length; index++) {
            const tile = tiles[index];
            const active = !reducedMotion && hovered === index;
            const target = active ? 1 : 0;
            tile.hover = reducedMotion ? 0 : tile.hover + (target - tile.hover) * 0.16;
            if (Math.abs(tile.hover - target) > 0.001) moving = true;
            const elapsed = now - (revealStart ?? now) - index * 42;
            const progress = reducedMotion ? 1 : Math.min(1, Math.max(0, elapsed / 760));
            const ease = 1 - Math.pow(1 - progress, 3);
            if (progress < 1) moving = true;
            const scale = (0.97 + 0.03 * ease) * (1 + tile.hover * 0.025);
            tile.mesh.scale.set((tw - 2) * scale, (th - 2) * scale, 1);
            tile.mesh.rotation.x = tile.hover * pointerY * 0.025;
            tile.mesh.rotation.y = tile.hover * pointerX * 0.025;
            tile.mesh.rotation.z = (1 - ease) * 0.012;
            tile.mesh.position.z = tile.hover * 0.15;
          }
          renderer.render(scene, camera);
          if (moving) frame = requestAnimationFrame(render);
        };
        const request = () => { if (!frame && !cancelled) frame = requestAnimationFrame(render); };
        const layout = () => {
          if (!element || !renderer) return;
          const rect = element.getBoundingClientRect();
          width = Math.max(1, rect.width); height = Math.max(1, rect.height);
          cols = width <= 600 ? 3 : 5; rows = cols === 3 ? 5 : 3;
          renderer.setSize(width, height);
          camera.right = width; camera.top = height; camera.updateProjectionMatrix();
          clearTiles();
          const tw = width / cols, th = height / rows;
          for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
            const service = (col + row * 2) % services.length;
            const map = loaded[service].clone();
            const image = map.image as { width: number; height: number };
            const imageRatio = image.width / image.height, tileRatio = tw / th;
            const rx = imageRatio > tileRatio ? tileRatio / imageRatio : 1;
            const ry = imageRatio > tileRatio ? 1 : imageRatio / tileRatio;
            map.repeat.set(rx, ry); map.offset.set((1 - rx) / 2, (1 - ry) / 2); map.needsUpdate = true;
            const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map }));
            mesh.position.set((col + 0.5) * tw, height - (row + 0.5) * th, 0);
            scene.add(mesh); tiles.push({ mesh, map, hover: 0 });
          }
          if (revealStart === null) revealStart = performance.now();
          request();
        };
        const move = (event: PointerEvent) => {
          if (reducedMotion || event.pointerType === "touch") return;
          const rect = element.getBoundingClientRect();
          pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
          pointerY = (0.5 - (event.clientY - rect.top) / rect.height) * 2;
          const col = Math.min(cols - 1, Math.max(0, Math.floor((event.clientX - rect.left) / rect.width * cols)));
          const row = Math.min(rows - 1, Math.max(0, Math.floor((event.clientY - rect.top) / rect.height * rows)));
          hovered = row * cols + col; request();
        };
        const leave = () => { hovered = -1; request(); };
        element.addEventListener("pointermove", move);
        element.addEventListener("pointerleave", leave);
        const lost = (event: Event) => { event.preventDefault(); canvas.classList.remove(styles.canvasReady); };
        canvas.addEventListener("webglcontextlost", lost);
        resize = new ResizeObserver(layout); resize.observe(element);
        cleanup = () => {
          element.removeEventListener("pointermove", move);
          element.removeEventListener("pointerleave", leave);
          canvas.removeEventListener("webglcontextlost", lost);
          clearTiles(); geometry.dispose();
        };
        layout();
        canvas.classList.add(styles.canvasReady);
      } catch {
        // Keep the animated photo grid when WebGL or a texture is unavailable.
      }
    }
    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame); resize?.disconnect(); cleanup();
      for (const texture of textures) texture.dispose();
      if (renderer) { renderer.domElement.remove(); renderer.dispose(); }
    };
  }, [reducedMotion]);

  return <div ref={host} className={styles.sceneHost} aria-hidden="true">
    {[5, 3].map(cols => <div key={cols} className={cols === 5 ? styles.desktopGrid : styles.mobileGrid}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {Array.from({ length: 15 }, (_, index) => {
        const service = ((index % cols) + Math.floor(index / cols) * 2) % services.length;
        return <div key={index} className={styles.fallbackTile}
          style={{ backgroundImage: `url("${services[service].image}")`, "--tile-delay": `${index * 42}ms` } as CSSProperties}>
          <span>{services[service].name}</span>
        </div>;
      })}
    </div>)}
  </div>;
}
