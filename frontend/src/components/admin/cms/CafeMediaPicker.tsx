"use client";
import {staffFetch} from '../staffFetch';

import React, { useRef, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { useToast } from "@/components/shared/ToastContext";
import { prepareUploadPayload } from "@/lib/mediaCompress";

interface CafeMediaPickerProps {
  label: string;
  value: string;
  sectionTag?: string;
  onChange: (url: string) => void;
  altValue?: string;
  onAltChange?: (alt: string) => void;
  altLabel?: string;
  focalX?: number;
  focalY?: number;
  onFocalChange?: (x: number, y: number) => void;
}

export default function CafeMediaPicker({
  label,
  value,
  sectionTag = "general",
  onChange,
  altValue,
  onAltChange,
  altLabel = "Alt Text",
  focalX,
  focalY,
  onFocalChange,
}: CafeMediaPickerProps) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [lastFile, setLastFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadFile = async (file: File) => {
    setLastFile(file);
    setUploadError(null);
    if (file.size > 25 * 1024 * 1024) {
      const msg = "File exceeds 25 MB limit.";
      setUploadError(msg);
      showToast(msg, "error");
      return;
    }

    setUploading(true);
    setProgress(25);
    try {
      const { filename, dataBase64 } = await prepareUploadPayload(file);
      setProgress(60);

      const res = await staffFetch(`${API_BASE_URL}/api/admin/cafe/media/upload`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename,
          dataBase64,
          section: sectionTag,
          altText: altValue || label,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Upload failed");
      }
      setProgress(100);
      onChange(json.url);
      showToast(json.deduplicated ? "Reused existing matching image." : "Image uploaded.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setUploadError(msg);
      showToast(msg, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2 rounded-2xl border border-white/12 bg-[#0B1B14]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
          {label}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="rounded-xl bg-[#F5C724] hover:bg-[#fed93c] px-3 py-1.5 text-[11px] font-bold text-[#122B21] cursor-pointer disabled:opacity-60"
          >
            {uploading ? "Uploading..." : "Upload Image"}
          </button>

          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="rounded-xl border border-red-400/35 px-2.5 py-1.5 text-[11px] font-semibold text-red-200 hover:bg-red-500/15 cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void uploadFile(f);
        }}
        className="hidden"
      />

      {uploading && (
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-[#F5C724] transition-all duration-150" style={{ width: `${progress}%` }} />
        </div>
      )}

      {uploadError && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-red-400/35 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-200">
          <span>{uploadError}</span>
          {lastFile && (
            <button
              type="button"
              onClick={() => void uploadFile(lastFile)}
              className="font-bold text-[#F5C724] cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {value ? (
        <div className="relative h-24 w-full overflow-hidden rounded-xl border border-white/12 bg-[#07130e]">
          <img src={value} alt={altValue || label} className="h-full w-full object-contain" />
          <span className="absolute bottom-1 left-2 rounded bg-[#0B1B14]/85 px-2 py-0.5 text-[10px] text-white/80 truncate max-w-[90%]">
            {value}
          </span>
        </div>
      ) : (
        <div className="flex h-16 items-center justify-center rounded-xl border border-dashed border-white/15 text-[11px] text-white/50">
          No image selected
        </div>
      )}

      {onAltChange && (
        <label className="block space-y-1">
          <span className="text-[11px] text-white/65">{altLabel}</span>
          <input
            type="text"
            value={altValue || ""}
            onChange={(e) => onAltChange(e.target.value)}
            placeholder="Accessible image description"
            className="w-full rounded-xl border border-white/15 bg-[#0B1B14] px-3 py-1.5 text-xs text-white focus:border-[#F5C724] focus:outline-none"
          />
        </label>
      )}

      {onFocalChange && (
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[10px] text-white/60">Focal X ({focalX ?? 50}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={focalX ?? 50}
              onChange={(e) => onFocalChange(Number(e.target.value), focalY ?? 50)}
              className="w-full accent-[#F5C724]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-white/60">Focal Y ({focalY ?? 50}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={focalY ?? 50}
              onChange={(e) => onFocalChange(focalX ?? 50, Number(e.target.value))}
              className="w-full accent-[#F5C724]"
            />
          </label>
        </div>
      )}


    </div>
  );
}
