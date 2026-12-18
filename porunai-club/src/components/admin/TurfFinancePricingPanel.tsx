"use client";

import React, { useMemo, useState } from "react";
import { IndianRupee, Plus } from "lucide-react";

type GstMode = "inclusive" | "exclusive" | "without";

interface LedgerItem {
  id: number;
  type: "income" | "expense";
  category: string;
  note: string;
  amount: number;
  date: string;
}

export default function TurfFinancePricingPanel() {
  const [gstMode, setGstMode] = useState<GstMode>("inclusive");
  const [gstPercent, setGstPercent] = useState(18);
  const [baseRate, setBaseRate] = useState(2400);
  const [weekendMultiplier, setWeekendMultiplier] = useState(1.2);

  const [ledger, setLedger] = useState<LedgerItem[]>([
    { id: 1, type: "income", category: "Slot Booking", note: "Pitch A · 7s Football (4 slots)", amount: 9600, date: "2026-12-14" },
    { id: 2, type: "income", category: "Academy Batch", note: "Junior Football Monthly", amount: 14000, date: "2026-12-14" },
    { id: 3, type: "expense", category: "Floodlights & Power", note: "LED driver & electricity", amount: 3200, date: "2026-12-14" },
    { id: 4, type: "expense", category: "Turf Maintenance", note: "Silica infill & brushing", amount: 2500, date: "2026-12-13" },
  ]);

  const [entryType, setEntryType] = useState<"income" | "expense">("income");
  const [entryCat, setEntryCat] = useState("");
  const [entryAmt, setEntryAmt] = useState("");

  const totals = useMemo(() => {
    const income = ledger.filter((l) => l.type === "income").reduce((s, l) => s + l.amount, 0);
    const expense = ledger.filter((l) => l.type === "expense").reduce((s, l) => s + l.amount, 0);
    return { income, expense, net: income - expense };
  }, [ledger]);

  const gstPreview = useMemo(() => {
    const rate = Math.round(baseRate * weekendMultiplier);
    if (gstMode === "without") {
      return { base: rate, gst: 0, total: rate };
    }
    if (gstMode === "exclusive") {
      const gst = Math.round((rate * gstPercent) / 100);
      return { base: rate, gst, total: rate + gst };
    }
    // inclusive
    const base = Math.round(rate / (1 + gstPercent / 100));
    return { base, gst: rate - base, total: rate };
  }, [baseRate, weekendMultiplier, gstMode, gstPercent]);

  const addLedger = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(entryAmt);
    if (!entryCat.trim() || !amt) return;
    setLedger((prev) => [
      {
        id: Date.now(),
        type: entryType,
        category: entryCat.trim(),
        note: "Manual entry",
        amount: amt,
        date: "2026-12-14",
      },
      ...prev,
    ]);
    setEntryCat("");
    setEntryAmt("");
  };

  return (
    <div className="space-y-6">
      {/* Section A: Payments Received, Booked Slots & Revenue Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          style={{ backgroundColor: "rgba(8, 17, 22, 0.68)" }}
          className="rounded-2xl border border-[#F5C724]/25 backdrop-blur-2xl p-4"
        >
          <div className="text-[11px] text-[#B5C7BF]">Total Payments Received</div>
          <div className="mt-1 text-2xl font-extrabold text-[#F5C724]">
            ₹{totals.income.toLocaleString("en-IN")}
          </div>
          <div className="text-[10px] text-emerald-300 mt-0.5">
            Razorpay ₹14,200 · UPI ₹9,400
          </div>
        </div>
        <div
          style={{ backgroundColor: "rgba(8, 17, 22, 0.68)" }}
          className="rounded-2xl border border-[#F5C724]/25 backdrop-blur-2xl p-4"
        >
          <div className="text-[11px] text-[#B5C7BF]">Total Slots Booked</div>
          <div className="mt-1 text-2xl font-extrabold text-[#F4F6F5]">
            38 Slots · 42 hrs
          </div>
          <div className="text-[10px] text-[#B5C7BF] mt-0.5">
            FB 20 · VB 8 · Cricket 10
          </div>
        </div>
        <div
          style={{ backgroundColor: "rgba(8, 17, 22, 0.68)" }}
          className="rounded-2xl border border-[#F5C724]/25 backdrop-blur-2xl p-4"
        >
          <div className="text-[11px] text-[#B5C7BF]">Pending / Split Dues</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-300">
            ₹3,600
          </div>
          <div className="text-[10px] text-amber-200/80 mt-0.5">
            3 squad splits pending
          </div>
        </div>
        <div
          style={{ backgroundColor: "rgba(18, 43, 33, 0.52)" }}
          className="rounded-2xl border border-emerald-400/35 backdrop-blur-2xl p-4"
        >
          <div className="text-[11px] text-emerald-300">Net Surplus (Income − Expense)</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-300">
            ₹{totals.net.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Section B: Income & Expense Ledger */}
      <div
        style={{ backgroundColor: "rgba(8, 17, 22, 0.68)" }}
        className="rounded-3xl border border-[#F5C724]/25 backdrop-blur-2xl p-6 space-y-4"
      >
        <h3 className="text-base font-bold text-[#F4F6F5] flex items-center gap-2">
          <IndianRupee className="h-4 w-4 text-[#F5C724]" />
          <span>Income &amp; Expense Ledger</span>
        </h3>

        <form onSubmit={addLedger} className="flex flex-wrap gap-2 text-xs">
          <select
            value={entryType}
            onChange={(e) => setEntryType(e.target.value as "income" | "expense")}
            className="rounded-xl border border-white/15 bg-[#122B21]/70 px-3 py-2 text-white"
          >
            <option value="income">+ Income</option>
            <option value="expense">− Expense</option>
          </select>
          <input
            required
            placeholder="Category (e.g. Net Repairs, Slot Booking)"
            value={entryCat}
            onChange={(e) => setEntryCat(e.target.value)}
            className="flex-1 min-w-[180px] rounded-xl border border-white/15 bg-[#122B21]/70 px-3 py-2 text-white"
          />
          <input
            required
            type="number"
            placeholder="Amount (₹)"
            value={entryAmt}
            onChange={(e) => setEntryAmt(e.target.value)}
            className="w-32 rounded-xl border border-white/15 bg-[#122B21]/70 px-3 py-2 text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#F5C724] px-4 py-2 font-extrabold text-[#081116] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Entry
          </button>
        </form>

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {ledger.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#122B21]/40 px-4 py-2.5 text-xs"
            >
              <div>
                <span
                  className={`mr-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    item.type === "income"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-red-500/20 text-red-300"
                  }`}
                >
                  {item.type}
                </span>
                <strong className="text-[#F4F6F5]">{item.category}</strong>{" "}
                <span className="text-[#B5C7BF]">· {item.note}</span>
              </div>
              <span
                className={`font-extrabold ${
                  item.type === "income" ? "text-emerald-300" : "text-red-300"
                }`}
              >
                {item.type === "income" ? "+" : "−"}₹
                {item.amount.toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Turf Pricing & 3-Way GST Format Engine */}
      <div
        style={{ backgroundColor: "rgba(18, 43, 33, 0.52)" }}
        className="rounded-3xl border border-[#F5C724]/30 backdrop-blur-2xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#F4F6F5]">
              Turf Pricing &amp; 3-Way GST Format Engine
            </h3>
            <p className="text-xs text-[#B5C7BF]">
              Switch between Inclusive of GST, Exclusive of GST, and Without GST
              with live checkout preview.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-[#F5C724]/30 bg-[#081116]/75 p-1 text-xs">
            {(
              [
                { id: "inclusive", label: "Inclusive of GST" },
                { id: "exclusive", label: "Exclusive of GST" },
                { id: "without", label: "Without GST" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setGstMode(m.id)}
                className={`rounded-full px-3.5 py-1.5 font-bold transition cursor-pointer ${
                  gstMode === m.id
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-[#F5C724] mb-1">
              Base Slot Rate (₹)
            </label>
            <input
              type="number"
              value={baseRate}
              onChange={(e) => setBaseRate(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-white/15 bg-[#081116]/75 px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-[#F5C724] mb-1">
              Weekend / Peak Multiplier
            </label>
            <input
              type="number"
              step="0.1"
              value={weekendMultiplier}
              onChange={(e) => setWeekendMultiplier(Number(e.target.value) || 1)}
              className="w-full rounded-xl border border-white/15 bg-[#081116]/75 px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-[#F5C724] mb-1">
              GST Slab (%)
            </label>
            <input
              type="number"
              value={gstPercent}
              onChange={(e) => setGstPercent(Number(e.target.value) || 0)}
              disabled={gstMode === "without"}
              className="w-full rounded-xl border border-white/15 bg-[#081116]/75 px-3 py-2 text-white disabled:opacity-40"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#F5C724]/30 bg-[#081116]/80 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div>
            <span className="text-[#B5C7BF]">Base Taxable:</span>{" "}
            <strong className="text-white">
              ₹{gstPreview.base.toLocaleString("en-IN")}
            </strong>
            <span className="mx-2 text-white/25">|</span>
            <span className="text-[#B5C7BF]">GST ({gstMode === "without" ? 0 : gstPercent}%):</span>{" "}
            <strong className="text-cyan-300">
              ₹{gstPreview.gst.toLocaleString("en-IN")}
            </strong>
          </div>
          <div className="text-base font-extrabold text-[#F5C724]">
            Checkout Total: ₹{gstPreview.total.toLocaleString("en-IN")}
          </div>
        </div>
      </div>
    </div>
  );
}
