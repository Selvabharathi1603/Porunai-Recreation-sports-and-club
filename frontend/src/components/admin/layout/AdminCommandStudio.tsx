"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  CheckCircle2,
  Droplets,
  ExternalLink,
  Eye,
  EyeOff,
  Focus,
  IndianRupee,
  Loader2,
  LogOut,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import AdminSidebar from "./AdminSidebar";
import CmsStudioPanel from "../cms/CmsStudioPanel";
import FinanceGstPanel from "../operations/FinanceGstPanel";
import StaffRbacPanel from "../operations/StaffRbacPanel";
import TurfCmsStudio from "../cms/TurfCmsStudio";
import TurfManagementStudio, { TurfAdminSection } from "../turf/TurfManagementStudio";
import CoworkingCmsStudio from "../cms/CoworkingCmsStudio";
import BanquetCmsStudio from "../cms/BanquetCmsStudio";
import CafeCmsStudio from "../cms/CafeCmsStudio";
import AboutCmsStudio from "../cms/AboutCmsStudio";
import BookNowAdminStudio from "../bookings/BookNowAdminStudio";
import PoolCmsStudio from "../cms/PoolCmsStudio";
import PoolSlotsAcademyPanel from "../pool/PoolSlotsAcademyPanel";
import PoolFinancePricingPanel from "../pool/PoolFinancePricingPanel";
import PoolCustomersWaQrPanel from "../pool/PoolCustomersWaQrPanel";
import IntegrationsMembersPanel from "../operations/IntegrationsMembersPanel";
import HomePageSettingsPanel from "../cms/HomePageSettingsPanel";
import UnifiedDeskPanel from "./UnifiedDeskPanel";
import { useToast } from "@/components/shared/ToastContext";
import {
  AdminModuleId,
  CmsSectionItem,
  INITIAL_CMS_SECTIONS,
  StaffUser,
} from "./AdminTypes";

const INITIAL_STAFF: StaffUser[] = [
  {
    id: 1,
    staff_code: "PSC-ADM-001",
    full_name: "Selva (Super Admin)",
    username: "selva.admin",
    role: "Super Admin",
    status: "Active",
    permissions_json: {
      overview: true,
      activity: true,
      cms: true,
      turf: true,
      pool: true,
      cowork: true,
      banquet: true,
      cafe: true,
      passes: true,
      finance: true,
      staff: true,
    },
  },
  {
    id: 2,
    staff_code: "PSC-STF-008",
    full_name: "Karthik Turf Lead",
    username: "karthik.turf",
    role: "Turf Operator",
    status: "Active",
    permissions_json: {
      overview: true,
      activity: true,
      turf: true,
    },
  },
  {
    id: 3,
    staff_code: "PSC-STF-011",
    full_name: "Priya Cafe KDS",
    username: "priya.kds",
    role: "Cafe KDS Staff",
    status: "Active",
    permissions_json: {
      overview: true,
      cafe: true,
    },
  },
];

export default function AdminCommandStudio() {
  const router = useRouter();
  const { showToast } = useToast();
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeModule, setActiveModule] = useState<AdminModuleId>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [highContrast, setHighContrast] = useState(false);
  const [cmsSections, setCmsSections] =
    useState<CmsSectionItem[]>(INITIAL_CMS_SECTIONS);
  const [staffList, setStaffList] = useState<StaffUser[]>(INITIAL_STAFF);
  const [currentUser, setCurrentUser] = useState<StaffUser>(INITIAL_STAFF[0]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/staff/me`, {
      credentials: "include",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (!data?.user) {
          router.replace("/admin/login");
          return;
        }
        setCurrentUser(data.user);
        setAuthenticated(true);
      })
      .catch(() => {
        if (active) router.replace("/admin/login");
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    await fetch(`${API_BASE_URL}/api/staff/logout`, {
      method: "POST",
      credentials: "include",
    }).catch(() => {});
    router.replace("/admin/login");
  };

  const [facilityVisibility, setFacilityVisibility] = useState<
    Record<string, boolean>
  >({
    turf: true,
    pool: true,
    cowork: true,
    banquet: true,
    cafe: true,
    passes: true,
  });

  const toggleFacilityVis = (key: string) => {
    setFacilityVisibility((prev) => {
      const next = !prev[key];
      showToast(`${key.toUpperCase()} visibility set to ${next ? "Visible" : "Hidden"}.`, "info");
      return { ...prev, [key]: next };
    });
  };

  if (authChecking || !authenticated) {
    return (
      <div className="min-h-screen bg-[#081116] text-white flex items-center justify-center gap-2 text-sm">
        <Loader2 className="h-4 w-4 animate-spin text-[#F5C724]" />
        <span>Verifying Staff Session...</span>
      </div>
    );
  }

  return (
    <div
      className={`relative min-h-screen w-full p-3 sm:p-4 transition-colors ${
        highContrast
          ? "bg-[#0b1b14] text-white"
          : "porunai-bg-shine text-[#F4F6F5]"
      }`}
    >
      {/* Ambient Gold & Emerald Orbs behind Pure Crystal Glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_55%_45%_at_18%_25%,rgba(245,199,36,0.18),transparent_65%),radial-gradient(ellipse_50%_45%_at_82%_75%,rgba(16,185,129,0.16),transparent_65%)]"
      />
      <div className="relative z-10 mx-auto max-w-[1600px] flex gap-4 sm:gap-6 items-start">
        <AdminSidebar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          currentUserRole={currentUser.role}
          currentUserName={currentUser.full_name}
          permissions={currentUser.permissions_json}
          highContrast={highContrast}
          onToggleContrast={() => setHighContrast((v) => !v)}
        />

        {/* Main Crystal & Gold Glass Content Stage */}
        <main
          className="flex-1 min-w-0 rounded-3xl border border-white/20 bg-gradient-to-br from-white/[0.09] via-[#122B21]/35 to-white/[0.03] backdrop-blur-2xl backdrop-saturate-150 p-5 sm:p-8 shadow-[0_24px_60px_rgba(6,18,13,0.55),inset_0_1px_1px_rgba(255,255,255,0.28)] min-h-[calc(100vh-2rem)]"
        >
          {/* Top Bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#F5C724]/20 pb-4">
            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-[#F5C724]/50 bg-[#F5C724]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F5C724]">
                    SUPER ADMIN
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B5C7BF]">
                    Porunai Crystal &amp; Gold Studio
                  </span>
                </div>
                <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#F4F6F5] capitalize">
                  {activeModule === "overview"
                    ? "Dashboard Overview"
                    : activeModule === "desk"
                    ? "Front Desk Walk-In, Gate Check-In & PlaySpots Sync"
                    : activeModule === "turf" || activeModule === "turf-dashboard"
                    ? "Turf · Operations Dashboard"
                    : activeModule === "turf-cms"
                    ? "Turf · Bilingual CMS Studio"
                    : activeModule === "turf-sports"
                    ? "Turf · Sports Management"
                    : activeModule === "turf-settings" || activeModule === "turf-slots"
                    ? "Turf · Booking Settings & Modes"
                    : activeModule === "turf-calendar"
                    ? "Turf · Monthly & Weekly Calendar"
                    : activeModule === "turf-pricing" || activeModule === "turf-finance"
                    ? "Turf · Pricing & Offers"
                    : activeModule === "turf-bookings"
                    ? "Turf · All Bookings"
                    : activeModule === "turf-manual"
                    ? "Turf · Manual Reception Booking"
                    : activeModule === "turf-recurring"
                    ? "Turf · Recurring Bookings"
                    : activeModule === "turf-maintenance"
                    ? "Turf · Maintenance & Holidays"
                    : activeModule === "turf-customers"
                    ? "Turf · Customers"
                    : activeModule === "turf-qr"
                    ? "Turf · QR Check-In"
                    : activeModule === "turf-reports"
                    ? "Turf · Reports & Audit Logs"
                    : activeModule === "pool-cms"
                    ? "Swimming Pool · CMS Studio"
                    : activeModule === "pool-slots"
                    ? "Swimming Pool · Slots & Academy Mark"
                    : activeModule === "pool-finance"
                    ? "Swimming Pool · Finance, Pricing & GST"
                    : activeModule === "pool-customers"
                    ? "Swimming Pool · Swimmers, WA & QR"
                    : activeModule === "cms"
                    ? "Global CMS Studio"
                    : activeModule === "about-cms"
                    ? "About Us · CMS Studio"
                    : activeModule}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHighContrast((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-[#F4F6F5] hover:border-[#F5C724] cursor-pointer"
              >
                <Focus className="h-3.5 w-3.5 text-[#F5C724]" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModule((m) => m)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-[#F4F6F5] hover:border-[#F5C724] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-emerald-300" />
                <span>Refresh</span>
              </button>
              <Link
                href={
                  activeModule === "cafe"
                    ? "/cafe"
                    : activeModule === "about-cms"
                    ? "/about"
                    : "/turf"
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-3.5 py-1.5 text-xs font-extrabold text-[#081116] transition"
              >
                <span>
                  {activeModule === "cafe"
                    ? "View Live Café Page"
                    : activeModule === "about-cms"
                    ? "View Live About Page"
                    : "View Live Turf Page"}
                </span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/80 hover:border-red-400 hover:text-red-200 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {activeModule === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: "Today's Revenue", value: "₹68,402", sub: "+14% vs yesterday", icon: IndianRupee },
                      { label: "Active Bookings", value: "24", sub: "Turf, Pool & Co-Work", icon: Activity },
                      { label: "Pool Telemetry", value: "7.4 pH · 27.5°C", sub: "UV Sanitization 100%", icon: Droplets },
                      { label: "Active Club Passes", value: "186", sub: "Gold & Platinum leading", icon: Users },
                    ].map((kpi) => {
                      const Icon = kpi.icon;
                      return (
                        <div
                          key={kpi.label}
                          className="rounded-2xl border border-white/15 bg-[#0f1e26]/70 p-5 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs text-[#B5C7BF]">
                            <span>{kpi.label}</span>
                            <Icon className="h-4 w-4 text-[#F5C724]" />
                          </div>
                          <div className="text-2xl font-extrabold text-[#F4F6F5]">
                            {kpi.value}
                          </div>
                          <div className="text-[11px] text-emerald-300">
                            {kpi.sub}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-3xl border border-white/15 bg-[#0f1e26]/60 p-6">
                    <h3 className="text-sm font-bold text-[#F5C724] mb-3 flex items-center gap-2">
                      <Sparkles className="h-4 w-4" />
                      Quick Facility Visibility Matrix
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      {Object.entries(facilityVisibility).map(([key, vis]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => toggleFacilityVis(key)}
                          className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                            vis
                              ? "border-emerald-400/35 bg-emerald-500/10"
                              : "border-amber-400/30 bg-slate-900/70"
                          }`}
                        >
                          <div className="text-xs font-bold uppercase text-[#F4F6F5]">
                            {key}
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                            {vis ? (
                              <>
                                <Eye className="h-3 w-3" /> Visible
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3 text-amber-300" />
                                <span className="text-amber-300">Hidden</span>
                              </>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeModule === "bookings" && <BookNowAdminStudio />}

              {activeModule === "desk" && (
                <UnifiedDeskPanel staffName={currentUser.full_name} />
              )}

              {activeModule === "activity" && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold">Live Activity &amp; Bookings</h2>
                  <div className="space-y-2.5">
                    {[
                      { ref: "POR-TUR-884120", fac: "Turf · 7s Football", who: "Tirunelveli Strikers", time: "07:00 PM – 08:00 PM", amt: "₹3,540" },
                      { ref: "POR-POO-441209", fac: "Pool · Lanes 3–4", who: "Arjun Krishnan", time: "06:00 AM – 07:00 AM", amt: "₹300" },
                      { ref: "POR-COW-992014", fac: "Co-Work · 4K Pod", who: "Zoho Alumni Team", time: "10:00 AM – 01:00 PM", amt: "₹2,700" },
                      { ref: "POR-BAN-310944", fac: "Banquet · Grand Reception", who: "Meenakshi Sundaram", time: "20 Dec · Evening", amt: "₹45,000 (Enquiry)" },
                    ].map((b) => (
                      <div
                        key={b.ref}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f1e26]/70 p-4 text-xs"
                      >
                        <div>
                          <span className="font-mono text-[#F5C724] font-bold">
                            {b.ref}
                          </span>
                          <div className="font-bold text-sm text-[#F4F6F5]">
                            {b.fac}
                          </div>
                          <div className="text-[#B5C7BF]">
                            {b.who} • {b.time}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-extrabold text-[#F5C724]">
                            {b.amt}
                          </div>
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Synced
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeModule === "turf-cms" && <TurfCmsStudio />}
              {(activeModule === "turf" ||
                activeModule === "turf-dashboard" ||
                activeModule === "turf-sports" ||
                activeModule === "turf-settings" ||
                activeModule === "turf-slots" ||
                activeModule === "turf-calendar" ||
                activeModule === "turf-pricing" ||
                activeModule === "turf-finance" ||
                activeModule === "turf-bookings" ||
                activeModule === "turf-manual" ||
                activeModule === "turf-recurring" ||
                activeModule === "turf-maintenance" ||
                activeModule === "turf-customers" ||
                activeModule === "turf-qr" ||
                activeModule === "turf-reports") && (
                <TurfManagementStudio
                  activeSection={
                    activeModule === "turf" || activeModule === "turf-dashboard"
                      ? "dashboard"
                      : activeModule === "turf-slots"
                      ? "settings"
                      : activeModule === "turf-finance"
                      ? "pricing"
                      : (activeModule.replace("turf-", "") as TurfAdminSection)
                  }
                  onNavigateSection={(sec) => setActiveModule(`turf-${sec}` as AdminModuleId)}
                />
              )}
              {activeModule === "pool-cms" && <PoolCmsStudio />}
              {activeModule === "pool-slots" && <PoolSlotsAcademyPanel />}
              {activeModule === "pool-finance" && <PoolFinancePricingPanel />}
              {activeModule === "pool-customers" && <PoolCustomersWaQrPanel />}

              {activeModule === "cms" && (
                <CmsStudioPanel
                  sections={cmsSections}
                  onUpdateSections={setCmsSections}
                />
              )}

              {activeModule === "cafe" && <CafeCmsStudio />}
              {activeModule === "about-cms" && <AboutCmsStudio />}

              {activeModule === "cowork" && <CoworkingCmsStudio />}
              {activeModule === "banquet" && <BanquetCmsStudio />}

              {(activeModule === "pool" ||
                activeModule === "passes") && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold capitalize">
                      {activeModule} Operations &amp; Live Storefront Sync
                    </h2>
                    <button
                      type="button"
                      onClick={() => toggleFacilityVis(activeModule)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                        facilityVisibility[activeModule]
                          ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                          : "border-amber-400/40 bg-slate-800 text-amber-300"
                      }`}
                    >
                      {facilityVisibility[activeModule] ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Storefront: Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Storefront: Not Visible
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-[#B5C7BF]">
                    Manage court/lane/desk/package pricing, slot blocks, and
                    live telemetry. Changes sync directly with the public{" "}
                    <code className="text-[#F5C724]">/{activeModule}</code>{" "}
                    route.
                  </p>
                </div>
              )}

              {activeModule === "finance" && <FinanceGstPanel />}

              {activeModule === "home-settings" && <HomePageSettingsPanel />}

              {activeModule === "integrations" && <IntegrationsMembersPanel />}

              {activeModule === "staff" && (
                <StaffRbacPanel
                  staffList={staffList}
                  onAddStaff={(u) => setStaffList((prev) => [u, ...prev])}
                  onImpersonate={(u) => {
                    setCurrentUser(u);
                    setActiveModule("overview");
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
