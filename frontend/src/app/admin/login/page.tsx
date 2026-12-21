"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";

const API_BASE = API_BASE_URL;

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/staff/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid Username / Staff ID or Password");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Unable to reach authentication server. Please verify the backend is running.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#0b1b14] via-[#122B21] to-[#081116] flex items-center justify-center p-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-3xl border border-[#F5C724]/30 bg-[#081116]/85 backdrop-blur-2xl p-8 space-y-5 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#17362A] text-[#F5C724]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[#F4F6F5]">
              Porunai Command Studio
            </h1>
            <p className="text-xs text-[#B5C7BF]">
              Staff &amp; Super Admin Sign In
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#B5C7BF]">Username or Staff ID</span>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. selva.admin or PSC-ADM-001"
              className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-4 py-3 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#B5C7BF]">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter staff password"
              className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-4 py-3 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] disabled:opacity-60 py-3 text-xs font-bold text-[#081116] transition cursor-pointer"
        >
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{submitting ? "Signing In..." : "Sign In to Command Studio"}</span>
        </button>
      </form>
    </main>
  );
}
