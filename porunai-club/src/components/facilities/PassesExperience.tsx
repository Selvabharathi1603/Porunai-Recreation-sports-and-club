"use client";

import React, { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  CheckCircle2,
  Crown,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export interface PassesHeroData {
  eyebrow: string;
  tamilTag: string;
  title: string;
  subtitle: string;
}

const ALL_INCLUSIVE_TIERS = [
  {
    id: "silver",
    name: "Silver Club Pass",
    monthly: 3500,
    badge: "Starter",
    desc: "Essential access to Saltwater Pool & Co-Work Lounge.",
    features: [
      "12 Saltwater Pool sessions / month",
      "6 Co-Work Day Passes / month",
      "5% Club Cafe privilege",
      "₹0.00 direct booking fee",
    ],
  },
  {
    id: "gold",
    name: "Gold Club Pass",
    monthly: 6500,
    badge: "Most Popular Choice",
    highlight: true,
    desc: "Unlimited Pool & Co-Work with Banquet & Cafe perks.",
    features: [
      "Unlimited Saltwater Pool lap sessions",
      "Unlimited Co-Work Flexi-Desk access",
      "15% Club Cafe & Banquet discount",
      "2 Guest Passes / month",
    ],
  },
  {
    id: "platinum",
    name: "Platinum Elite Pass",
    monthly: 11500,
    badge: "All-Access VIP",
    desc: "Dedicated desk, private coaching & priority banquet holds.",
    features: [
      "Dedicated Co-Work Desk + 4K Pod hours",
      "Unlimited Pool + 2 Swim Coaching sessions",
      "25% Club Cafe & Priority Banquet Hold",
      "6 Guest Passes / month",
    ],
  },
  {
    id: "quad",
    name: "Corporate & Family Quad Pass",
    monthly: 19500,
    badge: "4 Members",
    desc: "Unified club privileges for 4 family members or executives.",
    features: [
      "4 linked Digital Member QR Passes",
      "Unlimited Pool & Co-Work for all 4",
      "20% Banquet & Catering privilege",
      "Dedicated concierge WhatsApp line",
    ],
  },
];

const SERVICE_PASSES = [
  {
    id: "pool-monthly",
    name: "Saltwater Pool Monthly Pass",
    monthly: 2400,
    desc: "Unlimited 25m 6-lane saltwater lap sessions (Morning & Evening).",
  },
  {
    id: "cowork-monthly",
    name: "Co-Working Monthly Pass",
    monthly: 5500,
    desc: "Unlimited 1 Gbps fiber lounge access + 4 hrs 4K Meeting Pod.",
  },
  {
    id: "cafe-refuel",
    name: "Club Cafe Refuel Pass",
    monthly: 1800,
    desc: "20 artisan coffees or recovery bowls redeemable all month.",
  },
  {
    id: "banquet-priority",
    name: "Banquet Priority Patron",
    monthly: 4000,
    desc: "Priority date holds & 15% off Grand Reception / Summit packages.",
  },
];

const BUNDLE_FACILITIES = [
  { id: "pool", label: "Saltwater Pool (Unlimited Laps)", price: 2400 },
  { id: "cowork", label: "Co-Work Flexi-Desk", price: 4500 },
  { id: "pod", label: "4K Meeting Pod (6 hrs/mo)", price: 1800 },
  { id: "cafe", label: "Club Cafe Daily Brew Perk", price: 1500 },
  { id: "banquet", label: "Banquet Priority & 15% Off", price: 2000 },
];

export default function PassesExperience({ hero }: { hero: PassesHeroData }) {
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const [tab, setTab] = useState<"tiers" | "service" | "bundle">("tiers");
  const [selectedBundle, setSelectedBundle] = useState<string[]>([
    "pool",
    "cowork",
  ]);
  const [joinedRef, setJoinedRef] = useState<string | null>(null);
  const [activePassName, setActivePassName] = useState("Gold Club Pass");

  const calcPrice = (monthly: number) => {
    if (billing === "monthly") return monthly;
    return Math.round(monthly * 0.8);
  };

  const bundleStats = useMemo(() => {
    const raw = BUNDLE_FACILITIES.filter((f) =>
      selectedBundle.includes(f.id)
    ).reduce((sum, f) => sum + calcPrice(f.price), 0);
    const discountRate = selectedBundle.length >= 3 ? 0.15 : selectedBundle.length === 2 ? 0.1 : 0;
    const discount = Math.round(raw * discountRate);
    return {
      raw,
      discountRate: Math.round(discountRate * 100),
      discount,
      final: raw - discount,
    };
  }, [selectedBundle, billing]);

  const toggleBundleItem = (id: string) => {
    setSelectedBundle((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleJoin = (name: string) => {
    setActivePassName(name);
    setJoinedRef(`POR-PASS-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  return (
    <div className="porunai-bg-shine">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#F5C724]/15 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center space-y-5">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F4F6F5] max-w-4xl mx-auto leading-[1.1]">
            {hero.title}
          </h1>
          <p className="text-base sm:text-lg text-[#B5C7BF] max-w-2xl mx-auto">
            {hero.subtitle}
          </p>

          {/* Monthly vs Annual Switcher */}
          <div className="pt-2 flex justify-center">
            <div className="inline-flex items-center rounded-full border border-[#F5C724]/30 bg-[#081116] p-1">
              <button
                type="button"
                onClick={() => setBilling("monthly")}
                className={`rounded-full px-5 py-2 text-xs font-bold transition cursor-pointer ${
                  billing === "monthly"
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setBilling("annual")}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition cursor-pointer ${
                  billing === "annual"
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                <span>Annual Billing</span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                  Save 20%
                </span>
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            {[
              { id: "tiers", label: "All-Inclusive Club Tiers" },
              { id: "service", label: "Service-Specific Passes" },
              { id: "bundle", label: "Build Custom Bundle" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`rounded-full border px-5 py-2 text-xs font-semibold transition cursor-pointer ${
                  tab === t.id
                    ? "border-[#F5C724] bg-[#17362A] text-[#F5C724]"
                    : "border-white/15 bg-[#0f1e26]/70 text-[#B5C7BF] hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Tab Content */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {joinedRef && (
            <div className="mb-8 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span>
                  Instant Pass Activated for{" "}
                  <strong className="text-white">{activePassName}</strong> •
                  Reference: <strong className="text-white">{joinedRef}</strong>
                </span>
              </div>
              <span className="text-emerald-300 font-semibold">
                ₹0.00 Convenience Fee
              </span>
            </div>
          )}

          {tab === "tiers" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {ALL_INCLUSIVE_TIERS.map((tier) => (
                <div
                  key={tier.id}
                  className={`porunai-card-shine rounded-3xl p-6 flex flex-col justify-between ${
                    tier.highlight ? "ring-2 ring-[#F5C724]" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#F5C724]">
                        {tier.badge}
                      </span>
                    </div>
                    <h3 className="mt-2 text-xl font-bold text-[#F4F6F5]">
                      {tier.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#B5C7BF]">{tier.desc}</p>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-[#F5C724]">
                        ₹{calcPrice(tier.monthly).toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-[#B5C7BF]">/ month</span>
                    </div>

                    <ul className="mt-5 space-y-2.5 text-xs text-[#F4F6F5]/90">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleJoin(tier.name)}
                    className={`mt-6 w-full rounded-full py-3 text-xs font-bold transition cursor-pointer ${
                      tier.highlight
                        ? "bg-[#F5C724] hover:bg-[#ffd644] text-[#081116]"
                        : "border border-[#F5C724]/40 bg-[#081116] hover:bg-[#17362A] text-[#F5C724]"
                    }`}
                  >
                    Join {tier.name.split(" ")[0]}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === "service" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {SERVICE_PASSES.map((sp) => (
                <div
                  key={sp.id}
                  className="porunai-card-shine rounded-3xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      Service Pass
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[#F4F6F5]">
                      {sp.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#B5C7BF] leading-relaxed">
                      {sp.desc}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/10 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-extrabold text-[#F5C724]">
                        ₹{calcPrice(sp.monthly).toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-[#B5C7BF]">/ month</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJoin(sp.name)}
                      className="w-full rounded-full bg-[#F5C724] hover:bg-[#ffd644] py-2.5 text-xs font-bold text-[#081116] transition cursor-pointer"
                    >
                      Activate Pass
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "bundle" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-3 rounded-3xl border border-[#F5C724]/25 bg-[#081116]/85 p-6">
                <h3 className="text-lg font-bold text-[#F4F6F5]">
                  Select Facilities for Your Custom Bundle
                </h3>
                <p className="text-xs text-[#B5C7BF] pb-2">
                  Pick 2 facilities for 10% off, or 3+ facilities for 15% bundle
                  savings.
                </p>
                {BUNDLE_FACILITIES.map((item) => {
                  const checked = selectedBundle.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleBundleItem(item.id)}
                      className={`w-full flex items-center justify-between rounded-2xl border p-4 text-left transition cursor-pointer ${
                        checked
                          ? "border-[#F5C724] bg-[#17362A]/80"
                          : "border-white/10 bg-[#0f1e26]/70 hover:border-[#F5C724]/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                            checked
                              ? "border-[#F5C724] bg-[#F5C724] text-[#081116]"
                              : "border-white/30"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </div>
                        <span className="text-sm font-semibold text-[#F4F6F5]">
                          {item.label}
                        </span>
                      </div>
                      <span className="text-sm font-bold text-[#F5C724]">
                        ₹{calcPrice(item.price).toLocaleString("en-IN")}/mo
                      </span>
                    </button>
                  );
                })}
              </div>

              <aside className="lg:col-span-5 rounded-3xl border border-[#F5C724]/30 bg-gradient-to-b from-[#17362A]/90 to-[#081116]/95 p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-[#F5C724]">
                      Bespoke Pass Quote
                    </span>
                    <h3 className="text-lg font-bold text-[#F4F6F5]">
                      {selectedBundle.length} Facilities Selected
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    <Sparkles className="h-3 w-3" />
                    ₹0.00 Fee
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-[#B5C7BF]">
                    <span>Subtotal</span>
                    <span>₹{bundleStats.raw.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Bundle Discount ({bundleStats.discountRate}%)</span>
                    <span>-₹{bundleStats.discount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Direct Convenience Fee</span>
                    <span>₹0.00</span>
                  </div>
                  <div className="border-t border-white/10 pt-3 flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-[#F4F6F5]">
                      Monthly Quote
                    </span>
                    <span className="text-2xl font-extrabold text-[#F5C724]">
                      ₹{bundleStats.final.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedBundle.length === 0}
                  onClick={() => handleJoin("Custom Bespoke Bundle")}
                  className="w-full rounded-full bg-[#F5C724] hover:bg-[#ffd644] disabled:opacity-40 py-3.5 text-sm font-bold text-[#081116] transition cursor-pointer"
                >
                  Confirm Bespoke Pass
                </button>
              </aside>
            </div>
          )}
        </div>
      </section>

      {/* Comparison Matrix */}
      <section className="border-t border-white/10 py-12 sm:py-16 bg-[#081116]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-[#F4F6F5] mb-6">
            Tier Comparison Matrix
          </h2>
          <div className="overflow-x-auto rounded-3xl border border-white/10 bg-[#0f1e26]/70">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[#F5C724] uppercase tracking-wider">
                <tr>
                  <th className="p-4">Privilege</th>
                  <th className="p-4">Silver</th>
                  <th className="p-4">Gold</th>
                  <th className="p-4">Platinum</th>
                  <th className="p-4">Quad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-[#F4F6F5]/90">
                <tr>
                  <td className="p-4 font-semibold">Saltwater Pool</td>
                  <td className="p-4">12 / mo</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited + Coach</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited (4x)</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold">Co-Work Lounge</td>
                  <td className="p-4">6 days / mo</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited</td>
                  <td className="p-4 text-emerald-300 font-semibold">Dedicated Desk</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited (4x)</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold">Club Cafe & Banquet</td>
                  <td className="p-4">5% Off</td>
                  <td className="p-4">15% Off</td>
                  <td className="p-4">25% Off + Priority</td>
                  <td className="p-4">20% Off</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Interactive Digital Member Pass Preview */}
      <section id="digital-pass" className="border-t border-white/10 py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl border border-[#F5C724]/35 bg-gradient-to-br from-[#17362A] via-[#0f1e26] to-[#081116] p-6 sm:p-8 shadow-2xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#F5C724]/15 border border-[#F5C724]/40 px-3 py-1 text-[11px] font-bold text-[#F5C724]">
                <QrCode className="h-3.5 w-3.5" />
                <span>DIGITAL MEMBER PASS PREVIEW</span>
              </div>
              <h3 className="text-2xl font-extrabold text-[#F4F6F5]">
                {activePassName}
              </h3>
              <p className="text-xs text-[#B5C7BF]">
                Tap at Pool turnstiles, Co-Work biometric gates, and Club Cafe
                POS for instant member verification.
              </p>
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="rounded-2xl bg-[#081116]/70 border border-white/10 p-3">
                  <div className="text-[10px] text-[#B5C7BF]">Pool Laps</div>
                  <div className="text-base font-bold text-cyan-300">14 / mo</div>
                </div>
                <div className="rounded-2xl bg-[#081116]/70 border border-white/10 p-3">
                  <div className="text-[10px] text-[#B5C7BF]">Co-Work</div>
                  <div className="text-base font-bold text-[#F5C724]">42 hrs</div>
                </div>
                <div className="rounded-2xl bg-[#081116]/70 border border-white/10 p-3">
                  <div className="text-[10px] text-[#B5C7BF]">Status</div>
                  <div className="text-base font-bold text-emerald-300 flex items-center gap-1">
                    <ShieldCheck className="h-4 w-4" /> Active
                  </div>
                </div>
              </div>
            </div>

            <div className="md:col-span-4 flex flex-col items-center justify-center rounded-2xl bg-white p-4 text-[#081116]">
              <QRCodeSVG
                value={`PORUNAI-MEMBER:${activePassName}:${joinedRef || "DEMO-2026"}`}
                size={136}
                bgColor="#ffffff"
                fgColor="#081116"
              />
              <span className="mt-2 text-[10px] font-bold tracking-widest uppercase">
                {joinedRef || "POR-GOLD-2026"}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
