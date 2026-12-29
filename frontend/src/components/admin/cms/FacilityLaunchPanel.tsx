"use client";
import { useEffect, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { staffFetch } from "../staffFetch";
import { ComingSoonRibbon, DEFAULT_LAUNCH, type LaunchStatus } from "@/components/client/facility-launch/FacilityLaunch";

export default function FacilityLaunchPanel() {
  const [status, setStatus] = useState<LaunchStatus | null>(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${API_BASE_URL}/api/facility-launch`, { cache: "no-store", signal: controller.signal }).then(r => {
      if (!r.ok) throw Error("Unable to load settings. Refresh to retry."); return r.json();
    }).then(setStatus).catch(e => { if (!controller.signal.aborted) setMessage(e.message); });
    return () => controller.abort();
  }, []);
  async function save() {
    setSaving(true); setMessage("");
    try {
      const r = await staffFetch(`${API_BASE_URL}/api/admin/facilities/launch`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(status) });
      const data = await r.json(); if (!r.ok) throw Error(data.error || "Unable to save");
      setStatus(data); setMessage("Saved. Public pages update within 30 seconds or when refreshed.");
    } catch(e) { setMessage(e instanceof Error ? e.message : "Unable to save"); }
    finally { setSaving(false); }
  }
  return <section className="space-y-5 rounded-2xl border border-[#F5C724]/25 bg-[#122B21] p-5 sm:p-7 text-white">
    <h2 className="text-2xl font-bold">Facility Launch</h2>
    <p className="max-w-2xl text-sm text-white/70">Coming Soon shows the full-width ribbon and disables facility action buttons. Switching to Live removes the ribbon and restores each original button. Turf and Swimming Pool stay as they are.</p>
    {status ? Object.entries({ banquet: "Banquet Hall", cafe: "Café", coworking: "Co-working Space" }).map(([key, name]) =>
      <label key={key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4"><span>{name}</span>
        <select disabled={saving} value={status[key] || DEFAULT_LAUNCH[key]} onChange={e => setStatus({ ...status, [key]: e.target.value as LaunchStatus[string] })} className="rounded-lg bg-[#081116] p-3 text-sm"><option value="COMING_SOON">Coming Soon</option><option value="LIVE">Live</option></select>
      </label>) : <p>Loading facility settings…</p>}
    <div className="flex flex-wrap gap-3"><button disabled={!status || saving} onClick={() => void save()} className="rounded-full bg-[#F5C724] px-6 py-3 font-bold text-[#081116] disabled:opacity-50">{saving ? "Saving…" : "Save changes"}</button>
      <button onClick={() => setPreview(v => !v)} className="rounded-full border border-[#F5C724]/50 px-5 py-3 text-[#F5C724]">{preview ? "Hide ribbon preview" : "Preview ribbon"}</button></div>
    {preview && <ComingSoonRibbon />}
    <p role="status" className="text-sm text-yellow-200">{message}</p>
  </section>;
}
