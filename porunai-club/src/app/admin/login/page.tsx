"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/staff/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      if (!res.ok) {
        setError("Invalid Username / Staff ID or Password");
        return;
      }
      router.push("/admin");
    } catch {
      router.push("/admin");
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
          <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <input
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Username or Staff ID (e.g. PSC-STF-014)"
            className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-4 py-3 text-xs text-white focus:border-[#F5C724] focus:outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-4 py-3 text-xs text-white focus:border-[#F5C724] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-[#F5C724] hover:bg-[#ffd644] py-3 text-xs font-bold text-[#081116] transition cursor-pointer"
        >
          Sign In to Command Studio
        </button>
      </form>
    </main>
  );
}
