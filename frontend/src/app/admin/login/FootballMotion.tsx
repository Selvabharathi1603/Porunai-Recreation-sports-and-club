"use client";

import { useEffect, useRef } from "react";
import type * as Three from "three";
import styles from "./login.module.css";

export default function FootballMotion({ reducedMotion }: { reducedMotion: boolean }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let stopped = false, frame = 0;
    let renderer: Three.WebGLRenderer | undefined;
    let observer: ResizeObserver | undefined;
    let cleanup = () => {};
    const dispose: Array<() => void> = [];

    async function start() {
      try {
        const THREE = await import("three");
        if (stopped || !element) return;
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.25;
        renderer.setClearColor(0x000000, 0);
        const canvas = renderer.domElement;
        canvas.className = styles.footballCanvas;
        element.appendChild(canvas);

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
        camera.position.z = 900;
        const ball = new THREE.Group();
        scene.add(ball);

        // Build the 12 pentagons and 20 hexagons of a truncated icosahedron.
        const ico = new THREE.IcosahedronGeometry(1, 0);
        const position = ico.getAttribute("position");
        const vertices: Three.Vector3[] = [];
        const faces: number[][] = [];
        const lookup = new Map<string, number>();
        for (let i = 0; i < position.count; i += 3) {
          const face: number[] = [];
          for (let j = 0; j < 3; j++) {
            const v = new THREE.Vector3().fromBufferAttribute(position, i + j);
            const key = [v.x, v.y, v.z].map(n => Math.round(n * 10000)).join(",");
            let id = lookup.get(key);
            if (id === undefined) { id = vertices.length; lookup.set(key, id); vertices.push(v); }
            face.push(id);
          }
          faces.push(face);
        }
        ico.dispose();
        const neighbors = vertices.map(() => new Set<number>());
        for (const [a, b, c] of faces) {
          neighbors[a].add(b).add(c); neighbors[b].add(a).add(c); neighbors[c].add(a).add(b);
        }
        const cut = (a: number, b: number) => vertices[a].clone().multiplyScalar(2).add(vertices[b]).normalize();
        const light = new THREE.MeshStandardMaterial({ color: 0xe8e2cb, roughness: 0.68, metalness: 0.04 });
        const dark = new THREE.MeshStandardMaterial({ color: 0x18231f, roughness: 0.6, metalness: 0.06 });
        const seam = new THREE.MeshStandardMaterial({ color: 0x26332a, roughness: 0.88 });
        const coreGeometry = new THREE.SphereGeometry(0.981, 48, 32);
        ball.add(new THREE.Mesh(coreGeometry, seam));
        dispose.push(() => { coreGeometry.dispose(); light.dispose(); dark.dispose(); seam.dispose(); });

        const panel = (points: Three.Vector3[], material: Three.Material) => {
          const center = points.reduce((sum, v) => sum.add(v), new THREE.Vector3()).normalize();
          const inset = points.map(v => v.clone().lerp(center, 0.025).normalize());
          if (inset[1].clone().sub(inset[0]).cross(inset[2].clone().sub(inset[0])).dot(center) < 0) inset.reverse();
          const coords: number[] = [];
          const emit = (a: Three.Vector3, b: Three.Vector3, c: Three.Vector3) => {
            const ab = a.clone().add(b).normalize(), bc = b.clone().add(c).normalize(), ca = c.clone().add(a).normalize();
            for (const v of [a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca]) coords.push(v.x, v.y, v.z);
          };
          for (let i = 0; i < inset.length; i++) emit(center, inset[i], inset[(i + 1) % inset.length]);
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute("position", new THREE.Float32BufferAttribute(coords, 3));
          geometry.setAttribute("normal", new THREE.Float32BufferAttribute(coords, 3));
          ball.add(new THREE.Mesh(geometry, material));
          dispose.push(() => geometry.dispose());
        };
        vertices.forEach((v, i) => {
          const normal = v.clone().normalize();
          const ids = [...neighbors[i]];
          const axis = cut(i, ids[0]).sub(normal.clone().multiplyScalar(cut(i, ids[0]).dot(normal))).normalize();
          const second = normal.clone().cross(axis).normalize();
          const angle = (id: number) => {
            const point = cut(i, id);
            return Math.atan2(point.dot(second), point.dot(axis));
          };
          ids.sort((a, b) => angle(a) - angle(b));
          panel(ids.map(id => cut(i, id)), dark);
        });
        for (const [a, b, c] of faces) panel([cut(a, b), cut(b, a), cut(b, c), cut(c, b), cut(c, a), cut(a, c)], light);

        const volleyball = new THREE.Group();
        scene.add(volleyball);
        const volleyBase = new THREE.SphereGeometry(0.985, 48, 32);
        const volleySeam = new THREE.MeshStandardMaterial({ color: 0x324c65, roughness: 0.85 });
        volleyball.add(new THREE.Mesh(volleyBase, volleySeam));
        const volleyMats = [0xf0e9d1, 0x28649a, 0xe6b843].map(color =>
          new THREE.MeshStandardMaterial({ color, roughness: 0.64, side: THREE.DoubleSide }));
        dispose.push(() => { volleyBase.dispose(); volleySeam.dispose(); volleyMats.forEach(m => m.dispose()); });
        for (let band = 0; band < 3; band++) for (let section = 0; section < 6; section++) {
          const coords: number[] = [], normals: number[] = [];
          const point = (u: number, v: number) => {
            const latitude = -Math.PI / 2 + (band + 0.012 + v * 0.976) * Math.PI / 3;
            const longitude = (section + 0.012 + u * 0.976) * Math.PI / 3 + band * Math.PI / 6 + v * 0.12;
            return new THREE.Vector3(Math.cos(latitude) * Math.cos(longitude), Math.sin(latitude), Math.cos(latitude) * Math.sin(longitude));
          };
          for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) {
            const a = point(u / 8, v / 8), b = point((u + 1) / 8, v / 8);
            const c = point(u / 8, (v + 1) / 8), d = point((u + 1) / 8, (v + 1) / 8);
            for (const p of [a, c, b, b, c, d]) { coords.push(p.x, p.y, p.z); normals.push(p.x, p.y, p.z); }
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.Float32BufferAttribute(coords, 3));
          geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
          volleyball.add(new THREE.Mesh(geo, volleyMats[(section + band) % 3]));
          dispose.push(() => geo.dispose());
        }

        const cricket = new THREE.Group();
        scene.add(cricket);
        const cricketGeo = new THREE.SphereGeometry(1, 48, 32);
        const leather = new THREE.MeshStandardMaterial({ color: 0x9e2722, roughness: 0.38, metalness: 0.04 });
        const stitch = new THREE.MeshStandardMaterial({ color: 0xe5c497, roughness: 0.8 });
        cricket.add(new THREE.Mesh(cricketGeo, leather));
        const seamRing = new THREE.TorusGeometry(0.997, 0.012, 6, 96);
        for (const offset of [-0.045, 0, 0.045]) {
          const ring = new THREE.Mesh(seamRing, stitch);
          ring.rotation.x = Math.PI / 2 + offset;
          cricket.add(ring);
        }
        dispose.push(() => { cricketGeo.dispose(); seamRing.dispose(); leather.dispose(); stitch.dispose(); });

        const bat = new THREE.Group();
        scene.add(bat);
        const wood = new THREE.MeshStandardMaterial({ color: 0xd9a95d, roughness: 0.63 });
        const grip = new THREE.MeshStandardMaterial({ color: 0x243e35, roughness: 0.85 });
        const trim = new THREE.MeshStandardMaterial({ color: 0xc5a354, roughness: 0.55 });
        const bladeShape = new THREE.Shape();
        bladeShape.moveTo(-0.29, -1.34); bladeShape.quadraticCurveTo(0, -1.48, 0.29, -1.34);
        bladeShape.lineTo(0.29, 0.23); bladeShape.quadraticCurveTo(0.27, 0.45, 0.11, 0.56);
        bladeShape.lineTo(-0.11, 0.56); bladeShape.quadraticCurveTo(-0.27, 0.45, -0.29, 0.23); bladeShape.closePath();
        const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.15, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 3, steps: 1 });
        const blade = new THREE.Mesh(bladeGeo, wood); blade.position.z = -0.08; bat.add(blade);
        const handleGeo = new THREE.CylinderGeometry(0.095, 0.095, 1.03, 20);
        const handle = new THREE.Mesh(handleGeo, grip); handle.position.y = 1.04; bat.add(handle);
        const bandGeo = new THREE.TorusGeometry(0.097, 0.012, 6, 24);
        for (let i = 0; i < 9; i++) {
          const band = new THREE.Mesh(bandGeo, trim); band.rotation.x = Math.PI / 2; band.position.y = 0.6 + i * 0.11; bat.add(band);
        }
        dispose.push(() => { bladeGeo.dispose(); handleGeo.dispose(); bandGeo.dispose(); wood.dispose(); grip.dispose(); trim.dispose(); });

        scene.add(new THREE.HemisphereLight(0xfff5dc, 0x587661, 1.65));
        const key = new THREE.DirectionalLight(0xffe1a0, 2.6);
        key.position.set(-140, 200, 250); scene.add(key);
        const rim = new THREE.DirectionalLight(0xd0f0e3, 1.3);
        rim.position.set(160, 50, -100); scene.add(rim);

        const shadowCanvas = document.createElement("canvas");
        shadowCanvas.width = shadowCanvas.height = 128;
        const context = shadowCanvas.getContext("2d");
        if (context) {
          const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 60);
          gradient.addColorStop(0, "rgba(0,0,0,.55)"); gradient.addColorStop(1, "rgba(0,0,0,0)");
          context.fillStyle = gradient; context.fillRect(0, 0, 128, 128);
        }
        const shadowMap = new THREE.CanvasTexture(shadowCanvas);
        const shadowGeometry = new THREE.PlaneGeometry(1, 1);
        const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false });
        const shadows = Array.from({ length: 4 }, () => new THREE.Mesh(shadowGeometry, shadowMaterial));
        shadows.forEach(shadow => scene.add(shadow));
        dispose.push(() => { shadowMap.dispose(); shadowGeometry.dispose(); shadowMaterial.dispose(); });

        let width = 1, height = 1, radius = 20, hasDiagonalBoundary = true;
        let viewportLeft = 0, viewportTop = 0, layerLeft = 0, layerTop = 0, layerWidth = 1, layerHeight = 1;
        let pointer: { x: number; y: number } | null = null;
        const bodies = Array.from({ length: 4 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
        let displayed: { x: number; y: number; margin: number }[] = [];
        let dragging = -1, pointerId = -1, grabX = 0, grabY = 0;
        let dragTarget: { x: number; y: number } | null = null;
        let dragVelocity = { x: 0, y: 0 }, lastPointer: { x: number; y: number; time: number } | null = null;
        let dragDistance = 0, redraw = () => {};
        let visible = true, lastPaint = 0;
        const resizeScene = () => {
          if (!element || !renderer) return;
          const rect = element.getBoundingClientRect();
          const layerElement = element.parentElement;
          const layer = layerElement?.getBoundingClientRect();
          hasDiagonalBoundary = !layerElement || getComputedStyle(layerElement).clipPath !== "none";
          viewportLeft = rect.left; viewportTop = rect.top;
          if (layer) { layerLeft = layer.left; layerTop = layer.top; layerWidth = layer.width; layerHeight = layer.height; }
          width = Math.max(1, rect.width); height = Math.max(1, rect.height);
          const widthLimit = width * (hasDiagonalBoundary ? 0.12 : 0.14);
          const heightLimit = height * (hasDiagonalBoundary ? 0.23 : 0.33);
          radius = Math.max(12, Math.min(widthLimit, heightLimit, 105));
          renderer.setSize(width, height);
          camera.left = -width / 2; camera.right = width / 2;
          camera.top = height / 2; camera.bottom = -height / 2; camera.updateProjectionMatrix();
        };
        const parent = element.closest("main");
        const point = (event: PointerEvent) => {
          const rect = element.getBoundingClientRect();
          return { x: event.clientX - rect.left - width / 2, y: height / 2 - (event.clientY - rect.top) };
        };
        const hit = (p: { x: number; y: number }) => {
          let closest = -1, distance = Infinity;
          displayed.forEach((item, index) => {
            const d = Math.hypot(p.x - item.x, p.y - item.y) / item.margin;
            if (d <= 1 && d < distance) { closest = index; distance = d; }
          });
          return closest;
        };
        const move = (event: PointerEvent) => {
          const p = point(event);
          if (dragging >= 0 && event.pointerId === pointerId) {
            if (lastPointer) {
              const dt = Math.max(0.008, (event.timeStamp - lastPointer.time) / 1000);
              const dx = p.x - lastPointer.x, dy = p.y - lastPointer.y;
              dragDistance += Math.hypot(dx, dy);
              dragVelocity.x = dragVelocity.x * 0.55 + Math.max(-900, Math.min(900, dx / dt)) * 0.45;
              dragVelocity.y = dragVelocity.y * 0.55 + Math.max(-900, Math.min(900, dy / dt)) * 0.45;
            }
            lastPointer = { ...p, time: event.timeStamp };
            dragTarget = { x: p.x + grabX, y: p.y + grabY };
            if (reducedMotion) redraw();
            return;
          }
          if (event.pointerType === "touch") return;
          pointer = p;
          parent?.classList.toggle(styles.sportHover, hit(p) >= 0);
        };
        const down = (event: PointerEvent) => {
          if (event.button !== 0 || (event.target instanceof Element && event.target.closest("section, form, input, button, a, label"))) return;
          const p = point(event), index = hit(p);
          if (index < 0 || !parent) return;
          dragging = index; pointerId = event.pointerId; dragDistance = 0;
          grabX = displayed[index].x - p.x; grabY = displayed[index].y - p.y;
          dragTarget = { x: displayed[index].x, y: displayed[index].y };
          dragVelocity = { x: 0, y: 0 }; lastPointer = { ...p, time: event.timeStamp };
          bodies[index].vx = bodies[index].vy = 0;
          parent.setPointerCapture(event.pointerId);
          parent.classList.remove(styles.sportHover); parent.classList.add(styles.sportDragging);
          event.preventDefault();
          if (reducedMotion) redraw();
        };
        const up = (event: PointerEvent) => {
          if (dragging < 0 || event.pointerId !== pointerId) return;
          if (!reducedMotion && event.type !== "pointercancel") {
            const body = bodies[dragging];
            body.vx = dragDistance < 5 ? 260 : Math.max(-800, Math.min(800, dragVelocity.x));
            body.vy = dragDistance < 5 ? 360 : Math.max(-800, Math.min(800, dragVelocity.y));
          }
          dragging = -1; pointerId = -1; dragTarget = null; lastPointer = null;
          parent?.classList.remove(styles.sportDragging, styles.sportHover);
          if (reducedMotion) redraw();
        };
        const leave = () => { pointer = null; parent?.classList.remove(styles.sportHover); };
        parent?.addEventListener("pointermove", move);
        parent?.addEventListener("pointerdown", down);
        parent?.addEventListener("pointerup", up);
        parent?.addEventListener("pointercancel", up);
        parent?.addEventListener("lostpointercapture", up);
        parent?.addEventListener("pointerleave", leave);
        observer = new ResizeObserver(() => {
          resizeScene();
          if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
        });
        observer.observe(element); resizeScene();
        const visibility = new IntersectionObserver(entries => {
          visible = entries[0]?.isIntersecting ?? true;
          if (!visible) { cancelAnimationFrame(frame); frame = 0; }
          else if (!frame && !reducedMotion && !document.hidden) frame = requestAnimationFrame(draw);
        });
        visibility.observe(element);
        const draw = (time: number) => {
          frame = 0;
          if (stopped || !renderer || !visible || document.hidden) return;
          if (!reducedMotion && time - lastPaint < 32) { frame = requestAnimationFrame(draw); return; }
          const dt = Math.min(0.05, Math.max(0.008, (time - (lastPaint || time - 33)) / 1000));
          lastPaint = time;
          const t = reducedMotion ? 0 : time * (hasDiagonalBoundary ? 0.0009 : 0.00135);
          const objects = [
            { mesh: ball, u: 0.59, v: 0.72, ax: 0.17, ay: 0.11, phase: 0, size: 1, extent: 1.08 },
            { mesh: volleyball, u: 0.79, v: 0.43, ax: 0.11, ay: 0.12, phase: 2.1, size: 0.83, extent: 0.90 },
            { mesh: bat, u: 0.34, v: 0.76, ax: 0.12, ay: 0.10, phase: 3.2, size: 0.78, extent: 1.25 },
            { mesh: cricket, u: 0.73, v: 0.82, ax: 0.16, ay: 0.08, phase: 4.7, size: 0.49, extent: 0.53 },
          ];
          const rowPositions = [0.18, 0.43, 0.66, 0.85];
          const bases = objects.map(({ u, v, ax, ay, phase }, index) => {
            const centerX = hasDiagonalBoundary ? u : rowPositions[index];
            const centerY = hasDiagonalBoundary ? v : 0.5;
            const driftX = hasDiagonalBoundary ? ax : 0.055;
            const driftY = hasDiagonalBoundary ? ay : 0.14;
            const x = width * (centerX - 0.5 + driftX * Math.sin(t * (0.78 + index * 0.07) + phase));
            const y = height * (0.5 - centerY + driftY * Math.cos(t * (1.05 + index * 0.08) + phase));
            return { x, y };
          });
          const positions = bases.map((base, index) => {
            const body = bodies[index], margin = radius * objects[index].extent;
            if (dragging === index && dragTarget) {
              body.x = dragTarget.x - base.x; body.y = dragTarget.y - base.y;
              body.vx = body.vy = 0;
            } else if (!reducedMotion) {
              const dx = base.x + body.x - (pointer?.x ?? Infinity);
              const dy = base.y + body.y - (pointer?.y ?? Infinity);
              const distance = Math.hypot(dx, dy), reach = margin + 65;
              const push = distance > 0 && distance < reach ? (1 - distance / reach) * 520 : 0;
              const fx = push ? dx / distance * push : 0, fy = push ? dy / distance * push : 0;
              body.vx += (fx - 15 * body.x - 5.5 * body.vx) * dt;
              body.vy += (fy - 15 * body.y - 5.5 * body.vy) * dt;
              body.x += body.vx * dt; body.y += body.vy * dt;
            }
            return { x: base.x + body.x, y: base.y + body.y, margin };
          });
          const constrain = (p: typeof positions[number]) => {
            p.x = Math.max(-width / 2 + p.margin, Math.min(width / 2 - p.margin, p.x));
            const screenX = viewportLeft + width / 2 + p.x;
            const top = hasDiagonalBoundary
              ? viewportTop + height / 2 - (layerTop + layerHeight * (1 - (screenX - layerLeft) / layerWidth) + p.margin)
              : height / 2 - p.margin;
            p.y = Math.max(-height / 2 + p.margin, Math.min(p.y, top, height / 2 - p.margin));
          };
          positions.forEach(constrain);
          // Keep the moving equipment from passing through one another.
          for (let pass = 0; pass < 3; pass++) {
            for (let a = 0; a < positions.length; a++) for (let b = a + 1; b < positions.length; b++) {
              const first = positions[a], second = positions[b];
              const dx = second.x - first.x, dy = second.y - first.y;
              const distance = Math.hypot(dx, dy) || 0.001;
              const overlap = first.margin + second.margin - distance;
              if (overlap > 0) {
                const shiftX = dx / distance * overlap * 0.5, shiftY = dy / distance * overlap * 0.5;
                first.x -= shiftX; first.y -= shiftY; second.x += shiftX; second.y += shiftY;
                constrain(first); constrain(second);
              }
            }
          }
          displayed = positions.map(p => ({ ...p }));
          if (dragging >= 0) {
            bodies[dragging].x = positions[dragging].x - bases[dragging].x;
            bodies[dragging].y = positions[dragging].y - bases[dragging].y;
          }
          objects.forEach(({ mesh, size }, index) => {
            const { x: objX, y: objY } = positions[index];
            mesh.position.set(objX, objY, 0);
            mesh.scale.setScalar(radius * size);
            if (index === 2) mesh.rotation.set(0.12, 0.2 * Math.sin(t), -0.95 + 0.08 * Math.sin(t));
            else mesh.rotation.set(0.35 + t * (0.34 + index * 0.1), 0.5 + t * 0.5, -objX / radius * 0.7 + bodies[index].x / radius * 0.4);
            shadows[index].position.set(objX, objY - radius * size * (index === 2 ? 1.15 : 1.02), -radius * 2);
            shadows[index].scale.set(radius * size * 1.9, radius * size * 0.42, 1);
          });
          renderer.render(scene, camera);
          element.classList.add(styles.footballReady);
          if (!reducedMotion) frame = requestAnimationFrame(draw);
        };
        redraw = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw); };
        const onVisibility = () => {
          if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
          else if (!frame && visible) frame = requestAnimationFrame(draw);
        };
        document.addEventListener("visibilitychange", onVisibility);
        const lost = (event: Event) => {
          event.preventDefault(); cancelAnimationFrame(frame); frame = 0;
          element.classList.remove(styles.footballReady);
        };
        canvas.addEventListener("webglcontextlost", lost);
        cleanup = () => {
          visibility.disconnect();
          parent?.removeEventListener("pointermove", move); parent?.removeEventListener("pointerleave", leave);
          parent?.removeEventListener("pointerdown", down); parent?.removeEventListener("pointerup", up);
          parent?.removeEventListener("pointercancel", up); parent?.removeEventListener("lostpointercapture", up);
          parent?.classList.remove(styles.sportHover, styles.sportDragging);
          document.removeEventListener("visibilitychange", onVisibility);
          canvas.removeEventListener("webglcontextlost", lost);
        };
        frame = requestAnimationFrame(draw);
      } catch {
        // The SVG football remains available when WebGL is unsupported.
      }
    }
    void start();
    return () => {
      stopped = true; cancelAnimationFrame(frame); observer?.disconnect(); cleanup();
      for (const release of dispose) release();
      if (renderer) { renderer.domElement.remove(); renderer.dispose(); }
      element.classList.remove(styles.footballReady);
    };
  }, [reducedMotion]);

  return <div className={styles.footballLayer} aria-hidden="true">
    <div ref={host} className={styles.footballViewport}>
      <div className={`${styles.sportFallback} ${styles.footballFallback}`}>
        <svg viewBox="0 0 100 100">
          <defs><radialGradient id="ball-light" cx="30%" cy="25%"><stop stopColor="#fff9df"/><stop offset="1" stopColor="#a9a58e"/></radialGradient></defs>
          <circle cx="50" cy="50" r="47" fill="url(#ball-light)" stroke="#38453b" strokeWidth="2"/>
          <g fill="#25322a" stroke="#39483a" strokeWidth="1.5">
            <path d="M50 30 L68 43 L61 64 L39 64 L32 43 Z M19 16 L36 5 L43 18 L31 30 Z M81 16 L96 37 L79 39 L69 25 Z M11 57 L27 66 L25 83 L10 72 Z M64 78 L82 71 L88 84 L68 96 Z"/>
          </g>
          <path d="M50 30 L43 18 M68 43 L79 39 M61 64 L64 78 M39 64 L27 66 M32 43 L31 30 M25 83 L43 92 L68 96" fill="none" stroke="#475344" strokeWidth="1.5"/>
        </svg>
      </div>
      <div className={`${styles.sportFallback} ${styles.volleyballFallback}`}>
        <svg viewBox="0 0 100 100">
          <defs><clipPath id="volley-clip"><circle cx="50" cy="50" r="47"/></clipPath></defs>
          <g clipPath="url(#volley-clip)" stroke="#38516a" strokeWidth="1.5">
            <circle cx="50" cy="50" r="47" fill="#eee9d3"/>
            <path d="M-5 22 Q40 7 69 44 Q79 58 80 89 L68 105 Q67 65 51 49 Q31 27 -6 35 Z" fill="#e2b33e"/>
            <path d="M-7 40 Q29 32 47 52 Q62 70 62 105 L47 106 Q50 72 35 61 Q19 48 -5 54 Z" fill="#356fa1"/>
            <path d="M52 -5 Q70 10 81 36 Q91 57 96 78 L108 56 Q94 15 69 -7 Z" fill="#356fa1"/>
            <path d="M0 67 Q22 58 36 77 Q44 88 40 106 L22 106 Q29 82 7 80 Z" fill="#e2b33e"/>
          </g>
          <circle cx="50" cy="50" r="47" fill="none" stroke="#38516a" strokeWidth="2"/>
        </svg>
      </div>
      <div className={`${styles.sportFallback} ${styles.batFallback}`}>
        <svg viewBox="0 0 80 220">
          <path d="M28 82 Q29 73 35 66 L35 10 Q40 4 45 10 L45 66 Q51 73 52 82 L52 200 Q40 211 28 200 Z" fill="#d5a75f" stroke="#91652e" strokeWidth="2"/>
          <path d="M35 10 Q40 4 45 10 L45 66 L35 66 Z" fill="#28483a"/>
          <path d="M35 18 H45 M35 26 H45 M35 34 H45 M35 42 H45 M35 50 H45 M35 58 H45" stroke="#c5a354" strokeWidth="2"/>
          <path d="M35 84 V194 M41 80 V199 M47 87 V193" stroke="#b58747" strokeWidth="1.5"/>
        </svg>
      </div>
      <div className={`${styles.sportFallback} ${styles.cricketFallback}`}>
        <svg viewBox="0 0 100 100">
          <defs><radialGradient id="cricket-light" cx="28%" cy="22%"><stop stopColor="#d95a45"/><stop offset="1" stopColor="#76201b"/></radialGradient></defs>
          <circle cx="50" cy="50" r="47" fill="url(#cricket-light)" stroke="#72231c" strokeWidth="2"/>
          <g fill="none" stroke="#e5c497" strokeWidth="1.7" transform="rotate(-30 50 50)">
            <path d="M12 23 Q52 37 88 77 M10 28 Q50 42 85 82 M10 33 Q49 47 82 86"/>
          </g>
        </svg>
      </div>
    </div>
  </div>;
}
