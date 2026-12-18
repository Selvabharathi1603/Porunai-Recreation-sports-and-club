"use client";

import React, { useState } from "react";
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  ShieldAlert,
} from "lucide-react";

const ASSETS = [
  "Pitch A (7s Football)",
  "Pitch B (6s Football)",
  "Court V1 (Volleyball)",
  "Court V2 (Volleyball)",
  "Lane C1 (Box Cricket)",
  "Lane C2 (Box Cricket)",
  "Lane C3 (Box Cricket)",
];

interface AcademyBlock {
  id: number;
  batch: string;
  asset: string;
  days: string;
  timeWindow: string;
  active: boolean;
}

const TODAY_BOOKINGS = [
  {
    ref: "POR-TUR-884120",
    who: "Arjun Krishnan",
    phone: "+91 98765 43210",
    sport: "Football",
    asset: "Pitch A (7s Football)",
    time: "07:00 PM – 08:00 PM",
    amt: "₹2,400",
    type: "Confirmed · Razorpay",
  },
  {
    ref: "POR-TUR-884125",
    who: "Karthik Sundaram",
    phone: "+91 98421 11223",
    sport: "Cricket",
    asset: "Lane C1 (Box Cricket)",
    time: "08:00 PM – 09:00 PM",
    amt: "₹2,200",
    type: "Confirmed · UPI",
  },
  {
    ref: "POR-TUR-884131",
    who: "Meera Volleyball Squad",
    phone: "+91 97890 55443",
    sport: "Volleyball",
    asset: "Court V1 (Volleyball)",
    time: "06:00 PM – 07:00 PM",
    amt: "₹1,500",
    type: "Confirmed · UPI",
  },
  {
    ref: "POR-ACA-001",
    who: "Football Junior Academy",
    phone: "Coach Batch",
    sport: "Football",
    asset: "Pitch A (7s Football)",
    time: "04:30 PM – 06:00 PM",
    amt: "Academy",
    type: "Academy (Public: Booked)",
  },
];

export default function TurfSlotsAcademyPanel() {
  const [subTab, setSubTab] = useState<"rules" | "academy" | "booked">("rules");

  const [selectedAsset, setSelectedAsset] = useState(ASSETS[0]);
  const [allowedDurations, setAllowedDurations] = useState<string[]>([
    "30 min",
    "60 min",
    "90 min",
    "120 min",
  ]);
  const [bufferMins, setBufferMins] = useState("10");

  const toggleDuration = (dur: string) => {
    setAllowedDurations((prev) =>
      prev.includes(dur)
        ? prev.length > 1
          ? prev.filter((d) => d !== dur)
          : prev
        : [...prev, dur]
    );
  };
  const [advanceDays, setAdvanceDays] = useState("14");
  const [peakWindow, setPeakWindow] = useState("06:00 PM – 10:00 PM");
  const [instantConfirm, setInstantConfirm] = useState(true);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [academyBlocks, setAcademyBlocks] = useState<AcademyBlock[]>([
    {
      id: 1,
      batch: "Football Junior Academy",
      asset: "Pitch A (7s Football)",
      days: "Tue, Thu, Sat",
      timeWindow: "04:30 PM – 06:00 PM",
      active: true,
    },
    {
      id: 2,
      batch: "Box Cricket Nets Batch",
      asset: "Lane C1 (Box Cricket)",
      days: "Mon, Wed, Fri",
      timeWindow: "06:00 AM – 07:30 AM",
      active: true,
    },
  ]);

  const [newBatch, setNewBatch] = useState("");
  const [newDays, setNewDays] = useState("Mon–Fri");
  const [newWindow, setNewWindow] = useState("05:00 PM – 06:00 PM");
  const [sportFilter, setSportFilter] = useState("All");

  const toggleAcademy = (id: number) => {
    setAcademyBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, active: !b.active } : b))
    );
  };

  const addAcademyBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatch.trim()) return;
    setAcademyBlocks((prev) => [
      {
        id: Date.now(),
        batch: newBatch.trim(),
        asset: selectedAsset,
        days: newDays,
        timeWindow: newWindow,
        active: true,
      },
      ...prev,
    ]);
    setNewBatch("");
  };

  const filteredBookings =
    sportFilter === "All"
      ? TODAY_BOOKINGS
      : TODAY_BOOKINGS.filter((b) => b.sport === sportFilter);

  return (
    <div className="space-y-6">
      {/* Clear 3-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5C724]/20 pb-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "rules", label: "1. Slot Rules & Hours", icon: CalendarClock },
            { id: "academy", label: "2. Academy Training Blocks", icon: ShieldAlert },
            { id: "booked", label: "3. Today's Booked Slots", icon: CalendarCheck },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? "bg-[#F5C724] text-[#081116] shadow-md"
                    : "border border-white/15 bg-white/[0.04] text-[#B5C7BF] hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {savedMsg && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> {savedMsg}
          </span>
        )}
      </div>

      {/* TAB 1: Slot Rules & Hours */}
      {subTab === "rules" && (
        <div
          style={{ backgroundColor: "rgba(8, 17, 22, 0.68)" }}
          className="rounded-3xl border border-[#F5C724]/25 backdrop-blur-2xl p-6 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
        >
          <div>
            <h2 className="text-lg font-bold text-[#F4F6F5]">
              Configure Slot Rules &amp; Operating Hours
            </h2>
            <p className="text-xs text-[#B5C7BF]">
              Every setting below has a plain-English description so you know
              exactly how it affects players on <code>/turf</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="rounded-2xl border border-white/10 bg-[#122B21]/45 p-4 space-y-2">
              <label className="block font-extrabold text-[#F5C724]">
                Which Sport &amp; Court?
              </label>
              <p className="text-[11px] text-[#B5C7BF]">
                Pick the pitch, court, or cricket lane you want to configure.
              </p>
              <select
                value={selectedAsset}
                onChange={(e) => setSelectedAsset(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#081116]/85 px-3 py-2 text-white"
              >
                {ASSETS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#122B21]/45 p-4 space-y-2">
              <label className="block font-extrabold text-[#F5C724]">
                Allowed Slot Durations (Multi-Select)
              </label>
              <p className="text-[11px] text-[#B5C7BF]">
                Click to enable/disable all match lengths players can pick.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["30 min", "60 min", "90 min", "120 min"].map((dur) => {
                  const active = allowedDurations.includes(dur);
                  return (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => toggleDuration(dur)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                        active
                          ? "bg-[#F5C724] text-[#081116]"
                          : "border border-white/15 bg-[#081116]/70 text-[#B5C7BF]"
                      }`}
                    >
                      {dur}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#122B21]/45 p-4 space-y-2">
              <label className="block font-extrabold text-[#F5C724]">
                Break Between Games (Mins)
              </label>
              <p className="text-[11px] text-[#B5C7BF]">
                Gap between two squads for changeover &amp; turf check.
              </p>
              <input
                type="number"
                value={bufferMins}
                onChange={(e) => setBufferMins(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#081116]/85 px-3 py-2 text-white"
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#122B21]/45 p-4 space-y-2">
              <label className="block font-extrabold text-[#F5C724]">
                Advance Booking Window (Days)
              </label>
              <p className="text-[11px] text-[#B5C7BF]">
                How many days ahead players are allowed to book slots.
              </p>
              <input
                type="number"
                value={advanceDays}
                onChange={(e) => setAdvanceDays(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#081116]/85 px-3 py-2 text-white"
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#122B21]/45 p-4 space-y-2">
              <label className="block font-extrabold text-[#F5C724]">
                Peak Floodlight Hours
              </label>
              <p className="text-[11px] text-[#B5C7BF]">
                Evening window where peak pricing automatically applies.
              </p>
              <input
                type="text"
                value={peakWindow}
                onChange={(e) => setPeakWindow(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#081116]/85 px-3 py-2 text-white"
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#122B21]/45 p-4 space-y-2">
              <label className="block font-extrabold text-[#F5C724]">
                Booking Confirmation Rule
              </label>
              <p className="text-[11px] text-[#B5C7BF]">
                Confirm immediately on payment or hold for admin approval.
              </p>
              <button
                type="button"
                onClick={() => setInstantConfirm((v) => !v)}
                className={`w-full rounded-xl border px-3 py-2 font-bold cursor-pointer transition ${
                  instantConfirm
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                    : "border-amber-400/40 bg-amber-500/15 text-amber-300"
                }`}
              >
                {instantConfirm ? "Instant Confirm (Auto)" : "Manual Admin Approval"}
              </button>
            </div>
          </div>

          {/* Simple Player View Preview */}
          <div className="rounded-2xl border border-[#F5C724]/25 bg-[#122B21]/35 p-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#F5C724]">
              How Players See {selectedAsset} ({allowedDurations.join(", ")} · {bufferMins}m break)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[
                { time: "06:00 AM – 07:00 AM", status: "Available" },
                { time: "04:30 PM – 05:30 PM", status: "Booked" },
                { time: "06:00 PM – 07:00 PM", status: "Available (Peak)" },
                { time: "07:10 PM – 08:10 PM", status: "Booked" },
              ].map((s) => (
                <div
                  key={s.time}
                  className={`rounded-xl border p-2.5 ${
                    s.status === "Booked"
                      ? "border-white/10 bg-white/5 text-[#B5C7BF]"
                      : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                  }`}
                >
                  <div className="font-bold">{s.time}</div>
                  <div className="text-[10px] mt-0.5">{s.status}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSavedMsg(`Saved rules for ${selectedAsset}`);
                setTimeout(() => setSavedMsg(null), 2400);
              }}
              className="rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-6 py-2.5 text-xs font-extrabold text-[#081116] cursor-pointer"
            >
              Save Slot Settings
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Academy Training Blocks */}
      {subTab === "academy" && (
        <div
          style={{ backgroundColor: "rgba(18, 43, 33, 0.52)" }}
          className="rounded-3xl border border-[#F5C724]/30 backdrop-blur-2xl p-6 space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
        >
          <div>
            <h2 className="text-lg font-bold text-[#F4F6F5]">
              Academy Training Blocks (Auto-Booked on Public Site)
            </h2>
            <p className="text-xs text-[#B5C7BF]">
              Add recurring coaching hours below. Public players on{" "}
              <code>/turf</code> will only see these slots as{" "}
              <strong className="text-white">Booked</strong> (training details
              stay private to Admin).
            </p>
          </div>

          <form
            onSubmit={addAcademyBlock}
            className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs"
          >
            <input
              required
              placeholder="Batch Name (e.g. U-14 Football)"
              value={newBatch}
              onChange={(e) => setNewBatch(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#081116]/75 px-3 py-2.5 text-white"
            />
            <input
              value={newDays}
              onChange={(e) => setNewDays(e.target.value)}
              placeholder="Days (e.g. Tue, Thu, Sat)"
              className="rounded-xl border border-white/15 bg-[#081116]/75 px-3 py-2.5 text-white"
            />
            <input
              value={newWindow}
              onChange={(e) => setNewWindow(e.target.value)}
              placeholder="Time Window"
              className="rounded-xl border border-white/15 bg-[#081116]/75 px-3 py-2.5 text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F5C724] px-4 py-2.5 font-extrabold text-[#081116] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Academy Block
            </button>
          </form>

          <div className="space-y-2.5">
            {academyBlocks.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#081116]/65 p-4 text-xs"
              >
                <div>
                  <div className="font-bold text-sm text-[#F4F6F5]">{b.batch}</div>
                  <div className="text-[#B5C7BF] flex items-center gap-2 mt-0.5">
                    <span>{b.asset}</span>
                    <span>•</span>
                    <span>{b.days}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-[#F5C724]">
                      <Clock className="h-3 w-3" /> {b.timeWindow}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleAcademy(b.id)}
                  className={`rounded-full border px-4 py-1.5 font-bold cursor-pointer ${
                    b.active
                      ? "border-amber-400/45 bg-amber-500/15 text-amber-300"
                      : "border-white/15 bg-white/5 text-[#B5C7BF]"
                  }`}
                >
                  {b.active ? "Public View: Booked (Active)" : "Released"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Today's Booked Slots */}
      {subTab === "booked" && (
        <div
          style={{ backgroundColor: "rgba(8, 17, 22, 0.68)" }}
          className="rounded-3xl border border-[#F5C724]/25 backdrop-blur-2xl p-6 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#F4F6F5]">
                Today&apos;s Booked Slots — Full Details
              </h2>
              <p className="text-xs text-[#B5C7BF]">
                Filter by sport to inspect every booking, payment mode, and
                time slot today.
              </p>
            </div>
            <div className="flex gap-1.5">
              {["All", "Football", "Volleyball", "Cricket"].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSportFilter(sp)}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer ${
                    sportFilter === sp
                      ? "bg-[#F5C724] text-[#081116]"
                      : "border border-white/15 bg-white/[0.04] text-[#B5C7BF]"
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[#F5C724] uppercase tracking-wider">
                <tr>
                  <th className="p-3">Ref</th>
                  <th className="p-3">Player / Squad</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Court / Pitch</th>
                  <th className="p-3">Slot Time</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredBookings.map((row) => (
                  <tr key={row.ref} className="hover:bg-white/5">
                    <td className="p-3 font-mono text-[#F5C724] font-bold">
                      {row.ref}
                    </td>
                    <td className="p-3 font-bold text-[#F4F6F5]">{row.who}</td>
                    <td className="p-3 text-[#B5C7BF]">{row.phone}</td>
                    <td className="p-3">{row.asset}</td>
                    <td className="p-3">{row.time}</td>
                    <td className="p-3 font-bold text-[#F5C724]">{row.amt}</td>
                    <td className="p-3">
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        {row.type}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
