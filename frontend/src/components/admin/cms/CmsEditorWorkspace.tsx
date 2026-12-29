"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Monitor, Smartphone, Pencil, Eye, RotateCcw } from "lucide-react";

export type PreviewPage = "about" | "cafe" | "banquet" | "coworking" | "home" | "turf" | "pool" | "booking" | "events";
export interface CmsPreviewPayload { page: PreviewPage; data: unknown; section?: string }

/** The preview receives only local draft content. Saving remains the editor's responsibility. */
export default function CmsEditorWorkspace({ children, page, data, section, enabled = true }: CmsPreviewPayload & {
  children: ReactNode; enabled?: boolean;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLElement>(null);
  const [fieldLabel, setFieldLabel] = useState("");
  const latest = useRef({ page, data, section });
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [size, setSize] = useState({ width: 600, height: 600 });
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => { latest.current = { page, data, section }; }, [page, data, section]);
  useEffect(() => {
    if (!enabled || !editor.current) return;
    const root = editor.current;
    let pending = 0;
    const identify = (el: Element | null) => {
      if (!el || !root.contains(el)) return;
      const input = el as HTMLInputElement;
      const label = input.labels?.[0]?.textContent?.trim() || el.getAttribute("aria-label") || el.getAttribute("placeholder");
      if (label) setFieldLabel(label.slice(0, 80));
    };
    const focus = (event: FocusEvent) => {
      const target = event.target as HTMLInputElement;
      identify(target);
      if (["text", "search", "textarea"].includes(target.type) && target.value.trim().length >= 3) {
        frame.current?.contentWindow?.postMessage({ type: "porunai-preview-focus", text: target.value.trim().slice(0, 160) }, window.location.origin);
      }
    };
    const scroll = () => {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        const fields = root.querySelectorAll("input:not([type=hidden]), textarea, select");
        for (const field of fields) {
          const rect = field.getBoundingClientRect();
          if (rect.bottom > 100 && rect.top < window.innerHeight * .55) { identify(field); break; }
        }
      });
    };
    root.addEventListener("focusin", focus);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => { root.removeEventListener("focusin", focus); window.removeEventListener("scroll", scroll); cancelAnimationFrame(pending); };
  }, [enabled, section, tab]);
  useEffect(() => { setFieldLabel(""); }, [page, section]);
  useEffect(() => {
    if (!enabled || !viewport.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [enabled, tab]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "porunai-preview-ready") {
        setReady(true);
        frame.current?.contentWindow?.postMessage({ type: "porunai-cms-preview", payload: latest.current }, window.location.origin);
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  useEffect(() => {
    if (!enabled || !ready) return;
    const timer = window.setTimeout(() => {
      frame.current?.contentWindow?.postMessage({ type: "porunai-cms-preview", payload: { page, data, section } }, window.location.origin);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [page, data, section, ready, enabled]);

  if (!enabled) return <>{children}</>;
  const canvasWidth = device === "mobile" ? 390 : 1280;
  const scale = Math.min(size.width / canvasWidth, 1);
  return (
    <div className="cmsWorkspace" data-mobile-tab={tab}>
      <div className="cmsMobileTabs" aria-label="Editor view">
        <button type="button" aria-pressed={tab === "edit"} onClick={() => setTab("edit")}><Pencil size={16} /> Edit</button>
        <button type="button" aria-pressed={tab === "preview"} onClick={() => setTab("preview")}><Eye size={16} /> Preview</button>
      </div>
      <aside className="cmsPreviewPane" aria-label="Live draft preview">
        <div className="cmsPreviewToolbar">
          <div><span className="cmsLiveDot" /><strong>Live section preview</strong><small>{[section?.replace(/_/g, " "), fieldLabel].filter(Boolean).join(" · ") || "Select a section to preview"}</small></div>
          <div className="cmsPreviewDevices">
            <button type="button" title="Desktop preview" aria-label="Desktop preview" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}><Monitor size={17} /></button>
            <button type="button" title="Phone preview" aria-label="Phone preview" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}><Smartphone size={17} /></button>
            <button type="button" title="Restart preview" aria-label="Restart preview" onClick={() => { setReady(false); setRevision(v => v + 1); }}><RotateCcw size={16} /></button>
          </div>
        </div>
        <div className="cmsPreviewViewport" ref={viewport}>
          {!ready && <p className="cmsPreviewLoading" role="status">Preparing your preview…</p>}
          <iframe key={revision} ref={frame} title={`${page} live draft preview`} src="/admin/preview" sandbox="allow-scripts allow-same-origin"
            style={{ width: canvasWidth, height: `${size.height / Math.max(scale, .1)}px`, transform: `scale(${scale})`, transformOrigin: "top left", marginLeft: Math.max(0, (size.width - canvasWidth * scale) / 2) }} />
        </div>
        <p className="cmsPreviewFootnote">{device === "mobile" ? "390px phone" : "1280px desktop"} · Preview follows the selected section</p>
      </aside>
      <section ref={editor} className="cmsEditorPane" aria-label="Page editing controls">{children}</section>
    </div>
  );
}
