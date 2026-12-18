"use client";

import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  CheckCircle2,
  MessageCircle,
  QrCode,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";

const CUSTOMERS = [
  {
    id: 1,
    name: "Arjun Krishnan",
    phone: "+91 98765 43210",
    sport: "Football",
    bookings: 14,
    spent: 33600,
    lastDate: "2026-12-14",
    bails: 0,
    dues: 0,
  },
  {
    id: 2,
    name: "Karthik Sundaram",
    phone: "+91 98421 11223",
    sport: "Cricket",
    bookings: 9,
    spent: 19800,
    lastDate: "2026-12-13",
    bails: 1,
    dues: 400,
  },
  {
    id: 3,
    name: "Meera Volleyball Squad",
    phone: "+91 97890 55443",
    sport: "Volleyball",
    bookings: 6,
    spent: 9000,
    lastDate: "2026-12-12",
    bails: 0,
    dues: 0,
  },
];

const TEMPLATES = {
  confirmation:
    "Hi {{customer_name}}, your {{sport}} booking at {{asset_name}} on {{date}} ({{slot_time}}) is confirmed! Amount: ₹{{amount}}. QR Pass: {{qr_code_id}}",
  splitReminder:
    "Hi {{customer_name}}, friendly reminder for your pending turf share of ₹{{amount}} for {{sport}} on {{date}}. Settle via UPI!",
  subAlert:
    "Urgent Sub Needed! {{sport}} at {{asset_name}} ({{slot_time}}). Per-head: ₹{{amount}}. Reply YES to claim.",
  preMatch:
    "Match Reminder: Your {{sport}} slot at {{asset_name}} starts at {{slot_time}}. Present QR {{qr_code_id}} at gate.",
};

export default function TurfCustomersWaQrPanel() {
  const [search, setSearch] = useState("");
  const [dispatchMode, setDispatchMode] = useState<"AUTO" | "MANUAL">("AUTO");
  const [activeTpl, setActiveTpl] =
    useState<keyof typeof TEMPLATES>("confirmation");
  const [tplText, setTplText] = useState(TEMPLATES.confirmation);

  const [queue, setQueue] = useState([
    {
      token: "POR-QR-884120",
      customer: "Arjun Krishnan",
      sport: "Football · Pitch A",
      slot: "Today · 07:00 PM – 08:00 PM",
      waStatus: "Sent" as "Sent" | "Manual Pending" | "Queued",
      checkedIn: false,
    },
    {
      token: "POR-QR-884125",
      customer: "Karthik Sundaram",
      sport: "Box Cricket · Lane C1",
      slot: "Today · 08:00 PM – 09:00 PM",
      waStatus: "Manual Pending" as "Sent" | "Manual Pending" | "Queued",
      checkedIn: false,
    },
  ]);

  const [scanInput, setScanInput] = useState("POR-QR-884120");
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);

  const filteredCustomers = CUSTOMERS.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.sport.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
  );

  const handleManualSend = (token: string) => {
    setQueue((prev) =>
      prev.map((q) => (q.token === token ? { ...q, waStatus: "Sent" } : q))
    );
  };

  const handleVerifyQr = (e: React.FormEvent) => {
    e.preventDefault();
    const match = queue.find(
      (q) => q.token.toLowerCase() === scanInput.trim().toLowerCase()
    );
    if (!match) {
      setScanFeedback("QR Token not found in today's active turf bookings.");
      return;
    }
    if (match.checkedIn) {
      setScanFeedback(`Duplicate Scan Blocked: ${match.token} already Checked-In!`);
      return;
    }
    setQueue((prev) =>
      prev.map((q) =>
        q.token === match.token ? { ...q, checkedIn: true } : q
      )
    );
    setScanFeedback(
      `Verified / Checked-In ✓ ${match.customer} (${match.sport})`
    );
  };

  return (
    <div className="space-y-6">
      {/* Customer Directory */}
      <div
        style={{ backgroundColor: "rgba(8, 17, 22, 0.68)" }}
        className="rounded-3xl border border-[#F5C724]/25 backdrop-blur-2xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#F4F6F5]">
              Turf Customer Directory
            </h2>
            <p className="text-xs text-[#B5C7BF]">
              Track preferred sport, total spent, bail count, and pending split
              dues.
            </p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#B5C7BF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player or sport..."
              className="rounded-full border border-white/15 bg-[#122B21]/70 pl-8 pr-4 py-1.5 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[#F5C724] uppercase tracking-wider">
              <tr>
                <th className="p-3">Player / Squad</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Sport</th>
                <th className="p-3">Bookings</th>
                <th className="p-3">Spent</th>
                <th className="p-3">Bails / Dues</th>
                <th className="p-3">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredCustomers.map((c) => (
                <tr key={c.id} className="hover:bg-white/5">
                  <td className="p-3 font-bold text-[#F4F6F5]">{c.name}</td>
                  <td className="p-3 text-[#B5C7BF]">{c.phone}</td>
                  <td className="p-3 text-[#F5C724] font-semibold">{c.sport}</td>
                  <td className="p-3">{c.bookings}</td>
                  <td className="p-3 font-bold">
                    ₹{c.spent.toLocaleString("en-IN")}
                  </td>
                  <td className="p-3">
                    {c.bails} bails ·{" "}
                    <span className={c.dues > 0 ? "text-amber-300 font-bold" : "text-emerald-300"}>
                      ₹{c.dues} due
                    </span>
                  </td>
                  <td className="p-3">
                    <a
                      href={`https://wa.me/${c.phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <MessageCircle className="h-3 w-3" /> WhatsApp
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Auto vs. Manual WhatsApp + QR Dispatch & Templates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          style={{ backgroundColor: "rgba(18, 43, 33, 0.52)" }}
          className="lg:col-span-7 rounded-3xl border border-[#F5C724]/25 backdrop-blur-2xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#F4F6F5]">
                WhatsApp Templates &amp; Dispatch Mode
              </h3>
              <p className="text-xs text-[#B5C7BF]">
                Choose Automatic (AUTO) or Manual Dispatch Queue (MANUAL).
              </p>
            </div>
            <div className="inline-flex rounded-full border border-[#F5C724]/35 bg-[#081116] p-1 text-xs">
              {(["AUTO", "MANUAL"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDispatchMode(m)}
                  className={`rounded-full px-3.5 py-1 font-extrabold cursor-pointer ${
                    dispatchMode === m
                      ? "bg-[#F5C724] text-[#081116]"
                      : "text-[#B5C7BF]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "confirmation", label: "Booking + QR" },
                { id: "splitReminder", label: "Split Reminder" },
                { id: "subAlert", label: "Last-Minute Sub" },
                { id: "preMatch", label: "Pre-Match" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTpl(t.id);
                  setTplText(TEMPLATES[t.id]);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                  activeTpl === t.id
                    ? "bg-[#F5C724] text-[#081116]"
                    : "border border-white/15 bg-[#081116]/60 text-[#B5C7BF]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={tplText}
            onChange={(e) => setTplText(e.target.value)}
            className="w-full rounded-2xl border border-white/15 bg-[#081116]/75 p-3 text-xs text-emerald-200 focus:border-[#F5C724] focus:outline-none"
          />

          {/* Dispatch Queue */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#F5C724]">
              Slot Timings &amp; QR Dispatch Queue ({dispatchMode} Mode)
            </div>
            {queue.map((q) => (
              <div
                key={q.token}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#081116]/65 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-[#F5C724]">
                    {q.token}
                  </span>{" "}
                  · <strong className="text-white">{q.customer}</strong>
                  <div className="text-[11px] text-[#B5C7BF]">
                    {q.sport} · {q.slot}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      q.waStatus === "Sent"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {q.waStatus}
                  </span>
                  {q.waStatus !== "Sent" && (
                    <button
                      type="button"
                      onClick={() => handleManualSend(q.token)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F5C724] px-3 py-1 text-[11px] font-bold text-[#081116] cursor-pointer"
                    >
                      <Send className="h-3 w-3" /> Send QR &amp; Timings
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* QR Pass Generator & Check-In Verifier */}
        <div
          style={{ backgroundColor: "rgba(8, 17, 22, 0.68)" }}
          className="lg:col-span-5 rounded-3xl border border-[#F5C724]/30 backdrop-blur-2xl p-6 space-y-4"
        >
          <h3 className="text-base font-bold text-[#F4F6F5] flex items-center gap-2">
            <QrCode className="h-4 w-4 text-[#F5C724]" />
            <span>QR Pass &amp; Check-In Verifier</span>
          </h3>

          <div className="flex flex-col items-center rounded-2xl bg-white p-4 text-[#081116]">
            <QRCodeSVG
              value={`PORUNAI-TURF:${scanInput}`}
              size={128}
              bgColor="#ffffff"
              fgColor="#081116"
            />
            <span className="mt-2 font-mono text-[11px] font-bold">
              {scanInput}
            </span>
          </div>

          <form onSubmit={handleVerifyQr} className="flex gap-2 text-xs">
            <input
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan / Enter QR Token"
              className="flex-1 rounded-xl border border-white/15 bg-[#122B21]/70 px-3 py-2 text-white font-mono"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-4 py-2 font-extrabold text-[#081116] cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Verify
            </button>
          </form>

          {scanFeedback && (
            <div className="rounded-xl border border-[#F5C724]/35 bg-[#122B21]/70 p-3 text-xs font-semibold text-[#F5C724] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{scanFeedback}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
