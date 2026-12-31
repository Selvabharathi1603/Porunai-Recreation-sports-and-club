"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Monitor, Smartphone, Pencil, Eye, RotateCcw } from "lucide-react";

export type PreviewPage = "about" | "cafe" | "banquet" | "coworking" | "home" | "turf" | "pool" | "booking" | "events";
export interface CmsPreviewPayload { page: PreviewPage; data: unknown; section?: string }

export default function CmsEditorWorkspace({ children, page, data, section, enabled = true }: CmsPreviewPayload & {
  children: ReactNode;
  enabled?: boolean;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const comparisonFrame = useRef<HTMLIFrameElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLElement>(null);
  const sectionKey = `${page}:${section || ""}`;
  const [field, setField] = useState<{ sectionKey: string; label: string }>();
  const fieldLabel = field?.sectionKey === sectionKey ? field.label : "";
  const latest = useRef({ page, data, section });
  const baselines = useRef(new Map<string, CmsPreviewPayload>());
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [size, setSize] = useState({ width: 600, height: 600 });
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [compare, setCompare] = useState(false);
  const [divider, setDivider] = useState(50);

  useEffect(() => {
    latest.current = { page, data, section };
    if (enabled && !baselines.current.has(sectionKey)) {
      baselines.current.set(sectionKey, { page, data: structuredClone(data), section });
    }
  }, [page, data, section, sectionKey, enabled]);

  useEffect(() => {
    if (!enabled || !editor.current) return;
    const root = editor.current;
    const focus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)) return;
      const label = target.labels?.[0]?.textContent?.trim() || target.getAttribute("aria-label") || target.getAttribute("placeholder");
      if (label) setField({ sectionKey, label: label.slice(0, 80) });
      if (["text", "search", "textarea"].includes(target.type) && target.value.trim().length >= 3) {
        frame.current?.contentWindow?.postMessage({ type: "porunai-preview-focus", text: target.value.trim().slice(0, 160) }, window.location.origin);
      }
    };
    root.addEventListener("focusin", focus);
    return () => root.removeEventListener("focusin", focus);
  }, [enabled, sectionKey]);

  useEffect(() => {
    if (!enabled || !viewport.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [enabled, tab]);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== "porunai-preview-ready") return;
      if (event.source === comparisonFrame.current?.contentWindow) {
        const { page, section } = latest.current;
        const payload = baselines.current.get(`${page}:${section || ""}`);
        if (payload) comparisonFrame.current?.contentWindow?.postMessage({ type: "porunai-cms-preview", payload }, window.location.origin);
        return;
      }
      if (event.source === frame.current?.contentWindow) {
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

  useEffect(() => {
    if (!compare || !ready) return;
    const current = frame.current?.contentWindow;
    if (!current) return;
    const sync = () => comparisonFrame.current?.contentWindow?.scrollTo({ top: current.scrollY, behavior: "instant" });
    current.addEventListener("scroll", sync, { passive: true });
    return () => current.removeEventListener("scroll", sync);
  }, [compare, ready, sectionKey, revision]);

  if (!enabled) return <>{children}</>;
  const canvasWidth = device === "mobile" ? 390 : 1280;
  const scale = Math.min(size.width / canvasWidth, 1);
  const frameStyle = {
    width: canvasWidth,
    height: size.height / Math.max(scale, .1),
    transform: `scale(${scale})`,
    transformOrigin: "top left",
    marginLeft: Math.max(0, (size.width - canvasWidth * scale) / 2),
  };
  return (
    <div className="cmsWorkspace" data-mobile-tab={tab} data-preview-section={section}>
      <div className="cmsMobileTabs" aria-label="Editor view">
        <button type="button" aria-pressed={tab === "edit"} onClick={() => setTab("edit")}><Pencil size={16} /> Edit</button>
        <button type="button" aria-pressed={tab === "preview"} onClick={() => {
          if (window.matchMedia("(max-width: 600px)").matches) setDevice("mobile");
          setTab("preview");
        }}><Eye size={16} /> Preview</button>
      </div>
      <aside className="cmsPreviewPane" aria-label="Live draft preview">
        <div className="cmsPreviewToolbar">
          <div>
            <span className="cmsLiveDot" />
            <strong>Live section preview</strong>
            <small>{[section?.replace(/_/g, " "), fieldLabel].filter(Boolean).join(" · ") || "Select a section to preview"}</small>
          </div>
          <div className="cmsPreviewDevices">
            <button type="button" title="Desktop preview" aria-label="Desktop preview" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}><Monitor size={17} /></button>
            <button type="button" title="Phone preview" aria-label="Phone preview" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}><Smartphone size={17} /></button>
            <button type="button" title="Restart preview" aria-label="Restart preview" onClick={() => { setReady(false); setRevision(value => value + 1); }}><RotateCcw size={16} /></button>
          </div>
        </div>
        <div className="cmsPreviewFootnote cmsCompareControls">
          <button type="button" aria-pressed={compare} onClick={() => { setCompare(!compare); setDivider(50); }}>
            {compare ? "Close comparison" : "Compare edits"}
          </button>
          {compare ? (
            <label className="cmsCompareRange">
              <span>Before edits</span>
              <input aria-label="Before and draft comparison divider" type="range" min={0} max={100} value={divider} onChange={event => setDivider(Number(event.target.value))} />
              <span>Draft</span>
            </label>
          ) : <span>{device === "mobile" ? "Phone preview" : "Desktop preview"}</span>}
        </div>
        <div className="cmsPreviewViewport" ref={viewport}>
          {!ready && <p className="cmsPreviewLoading" role="status">Preparing your preview…</p>}
          <iframe key={revision} ref={frame} title={`${page} live draft preview`} src="/admin/preview" sandbox="allow-scripts allow-same-origin" style={frameStyle} />
          {compare && ready && (
            <>
              <div className="cmsCompareOverlay" style={{ clipPath: `inset(0 ${100 - divider}% 0 0)` }}>
                <iframe key={sectionKey} ref={comparisonFrame} title="Section before edits" src="/admin/preview"
                  sandbox="allow-scripts allow-same-origin" style={frameStyle} tabIndex={-1} />
              </div>
              <div className="cmsCompareLine" style={{ left: `${divider}%` }} />
            </>
          )}
        </div>
      </aside>
      <section ref={editor} className="cmsEditorPane" aria-label="Page editing controls">{children}</section>
    </div>
  );
}
