"use client";

import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ExternalLink, Monitor, RefreshCw, Save } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { staffFetch } from "../staffFetch";
import { useToast } from "@/components/shared/ToastContext";
import { TvDisplayConfig, TvServiceMode, TvStatusPayload } from "@/types/tv";

const SERVICE_META: Array<{
  key: keyof TvDisplayConfig["services"];
  title: string;
}> = [
  { key: "turf", title: "Turf Arena" },
  { key: "pool", title: "Swimming Pool" },
  { key: "coworking", title: "Coworking Space" },
  { key: "banquet", title: "Grand Banquet Hall" },
  { key: "cafe", title: "Cafe & Lounge" },
];

export default function TvDisplayAdminPanel() {
  const { showToast } = useToast();
  const [config, setConfig] = useState<TvDisplayConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/tv`, { cache: "no-store" });
      if (!res.ok) throw new Error("Unable to load TV config");
      const json = (await res.json()) as TvStatusPayload;
      setConfig(json.config);
    } catch {
      showToast("Failed to load Lobby TV configuration.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadConfig();
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const res = await staffFetch(`${API_BASE_URL}/api/admin/tv/config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || "Failed to save Lobby TV config.", "error");
        return;
      }
      if (json.config) setConfig(json.config);
      showToast("Lobby TV settings saved to PostgreSQL.", "success");
    } catch {
      showToast("Network error while saving Lobby TV settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config) {
    return (
      <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 text-xs text-[#B5C7BF]">
        Loading Lobby TV configuration...
      </div>
    );
  }

  const updateService = (
    key: keyof TvDisplayConfig["services"],
    patch: Partial<{ mode: TvServiceMode; label: string; note: string }>
  ) => {
    setConfig({
      ...config,
      services: {
        ...config.services,
        [key]: { ...config.services[key], ...patch },
      },
    });
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-3xl border border-[#F5C724]/25 bg-[#081116]/85 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#F5C724]">
            <Monitor className="h-4 w-4" />
            <span>Lobby TV / Projector Status Board</span>
          </div>
          <p className="text-[11px] text-[#B5C7BF]">
            Fullscreen 16:9 live status board for lobby TVs &amp; projectors. Auto-refreshes every 20 seconds with zero customer PII.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/tv"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-4 py-2 text-xs font-bold text-[#081116] transition"
          >
            <span>Open /tv Fullscreen</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="/admin/tv"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C724]/45 px-4 py-2 text-xs font-bold text-[#F5C724] hover:bg-[#F5C724]/10 transition"
          >
            <span>Open /admin/tv</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => void loadConfig()}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-white/80 hover:text-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Board Text & Notes */}
      <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#F5C724]">Board Titles &amp; Arena Notes</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block space-y-1 md:col-span-3">
            <span className="text-[#B5C7BF]">TV Header Title</span>
            <input
              value={config.boardTitle ?? "Porunai Sports & Recreation Club · Tirunelveli"}
              onChange={(e) => setConfig({ ...config, boardTitle: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
            />
          </label>
          <label className="block space-y-1 md:col-span-2">
            <span className="text-[#B5C7BF]">Turf Footer Note</span>
            <input
              value={config.turfNote ?? "Football · Cricket · Volleyball · Non-marking shoes only"}
              onChange={(e) => setConfig({ ...config, turfNote: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[#B5C7BF]">Pool Footer Note</span>
            <input
              value={config.poolNote ?? "Shower & proper swimwear compulsory"}
              onChange={(e) => setConfig({ ...config, poolNote: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
            />
          </label>
        </div>
      </div>

      {/* QR Code Settings */}
      <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-4">
          <h3 className="text-sm font-bold text-[#F5C724]">Booking QR Code Settings</h3>
          <label className="block space-y-1">
            <span className="text-[#B5C7BF]">QR Target URL (Swap dummy URL with live booking URL)</span>
            <input
              value={config.bookingQrUrl}
              onChange={(e) => setConfig({ ...config, bookingQrUrl: e.target.value })}
              placeholder="https://porunaiclub.in/book-now"
              className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-[#B5C7BF]">QR Header Badge</span>
              <input
                value={config.bookingQrLabel}
                onChange={(e) => setConfig({ ...config, bookingQrLabel: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#B5C7BF]">QR Subtext</span>
              <input
                value={config.bookingQrSubtext}
                onChange={(e) => setConfig({ ...config, bookingQrSubtext: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
              />
            </label>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#0f1e26]/70 p-4">
          <div className="rounded-xl bg-white p-3">
            <QRCodeSVG value={config.bookingQrUrl || "https://example.com"} size={120} />
          </div>
          <span className="text-[11px] font-semibold text-[#B5C7BF]">Live QR Preview</span>
        </div>
      </div>

      {/* Phase 1 / Phase 2 Service Visibility Toggles */}
      <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#F5C724]">
            Service Display Modes (Phase 1 → Phase 2)
          </h3>
          <p className="text-[11px] text-[#B5C7BF]">
            Flip any service from Coming Soon to LIVE to automatically expand the TV board layout.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SERVICE_META.map(({ key, title }) => {
            const svc = config.services[key];
            return (
              <div
                key={key}
                className="rounded-2xl border border-white/10 bg-[#0f1e26]/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-white">{title}</span>
                  <select
                    value={svc.mode}
                    onChange={(e) =>
                      updateService(key, { mode: e.target.value as TvServiceMode })
                    }
                    className="rounded-lg border border-white/15 bg-[#081116] px-2.5 py-1.5 text-xs font-bold text-[#F5C724]"
                  >
                    <option value="LIVE">LIVE</option>
                    <option value="COMING_SOON">COMING_SOON</option>
                  </select>
                </div>

                {svc.mode === "COMING_SOON" && (
                  <div className="space-y-2">
                    <input
                      value={svc.label || "Coming Soon"}
                      onChange={(e) => updateService(key, { label: e.target.value })}
                      placeholder="Coming Soon"
                      className="w-full rounded-lg border border-white/15 bg-[#081116] px-3 py-1.5 text-xs text-white"
                    />
                    <input
                      value={svc.note || ""}
                      onChange={(e) => updateService(key, { note: e.target.value })}
                      placeholder="Short note"
                      className="w-full rounded-lg border border-white/15 bg-[#081116] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving..." : "Save Lobby TV Settings"}</span>
        </button>
      </div>
    </div>
  );
}
