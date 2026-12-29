"use client";
import { useRef, useState } from "react";
import { Upload, Trash2 } from "lucide-react";
import { staffFetch } from "../staffFetch";
import { API_BASE_URL } from "@/lib/api";
import { prepareUploadPayload } from "@/lib/mediaCompress";
import { useToast } from "@/components/shared/ToastContext";

interface Props { label: string; value: string; accept?: "image" | "video" | "both"; onChange: (url: string) => void; }
export default function CoworkingMediaPicker({ label, value, accept = "image", onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();
  async function upload(file: File) {
    if (file.size > 45 * 1024 ** 2) { showToast("Choose a file under 45 MB.", "error"); return; }
    setBusy(true);
    try {
      const { filename, dataBase64 } = await prepareUploadPayload(file);
      const res = await staffFetch(API_BASE_URL + "/api/admin/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename, dataBase64 }) });
      const result = await res.json();
      if (!res.ok || !result.url) throw Error(result.error || "Upload failed.");
      onChange(result.url); showToast("File uploaded.", "success");
    } catch (error) { showToast((error as Error).message, "error"); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }
  return <div className="space-y-3 rounded-xl border border-white/15 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{label}</span>
      <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-[#F5C724] px-3 py-2 text-[#122B21] font-semibold" disabled={busy} onClick={() => input.current?.click()}><Upload size={16} /> {busy ? "Uploading…" : "Upload from computer"}</button>
      {value && <button type="button" aria-label={`Remove ${label}`} onClick={() => onChange("")}><Trash2 size={16} /></button>}
    </div>
    <input ref={input} type="file" className="hidden" accept={accept === "video" ? "video/mp4,video/webm" : accept === "both" ? "image/*,video/mp4,video/webm" : "image/*"} onChange={e => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
    {value && (/\.(mp4|webm)(\?|$)/i.test(value) ? <video src={value} controls className="max-h-32 w-full rounded-lg" /> : <img src={value} alt={label} className="max-h-32 w-full rounded-lg object-contain" />)}
  </div>;
}
