"use client";

import { API_BASE_URL } from "@/lib/api";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import styles from "./MyBookings.module.css";
import BookingDepthCard from "./BookingDepthCard";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  LogIn,
  RefreshCw,
  Ticket,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/client/auth/AuthContext";

const API_BASE = API_BASE_URL;

interface UserBookingItem {
  id: string;
  booking_reference: string;
  service_slug: string;
  sport_slug?: string | null;
  resource_name?: string;
  source?: string;
  external_booking_id?: string | null;
  booking_date: string;
  start_time: string;
  end_time: string;
  guest_count: number;
  total_amount: string | number;
  booking_status: string;
  payment_status: string;
  refund_amount?: string | number;
  refund_status?: string;
  qr_token?: string | null;
  qr_status?: string | null;
  scanned_at?: string | null;
  slots?: Array<{ start_time: string; end_time: string; slot_status: string }>;
}

type BookingTab = "upcoming" | "past" | "cancelled";

function BookingQrPass({ token, active, status }: { token: string; active: boolean; status?: string | null }) {
  const [revealed, setRevealed] = useState(false);

  if (!active) {
    return (
      <div className="sm:w-40 shrink-0 rounded-2xl border border-[#F5C724]/30 bg-[#081116] p-3 flex flex-col items-center justify-center text-center gap-2">
        <div className="rounded-xl bg-white p-2"><QRCodeSVG value={token} size={92} level="M" /></div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#F5C724]">{status || "QR Pass"}</div>
        <div className="font-mono text-[9px] text-[#B5C7BF] break-all">{token}</div>
      </div>
    );
  }

  return (
    <div className="sm:w-40 shrink-0 rounded-2xl border border-[#F5C724]/30 bg-[#081116] p-3 flex flex-col items-center justify-center text-center gap-2">
      <div className={styles.passPerspective}>
        <div className={`${styles.passFlip} ${revealed ? styles.passRevealed : ""}`}>
          <div className={`${styles.passFace} ${styles.passFront}`} aria-hidden={revealed}>
            <Ticket className="h-8 w-8 text-[#F5C724]" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5C724]">Club Pass</span>
          </div>
          <div className={`${styles.passFace} ${styles.passBack}`} aria-hidden={!revealed}>
            <QRCodeSVG value={token} size={92} level="M" bgColor="#ffffff" fgColor="#081116" />
          </div>
        </div>
      </div>
      <button type="button" aria-expanded={revealed} onClick={() => setRevealed(!revealed)}
        className={`${styles.actionButton} rounded-full border border-[#F5C724]/45 px-3 py-1.5 text-xs font-bold text-[#F5C724] hover:bg-[#F5C724]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C724]`}>
        {revealed ? "Hide QR" : "View QR Pass"}
      </button>
      <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5C724]">One-Time QR Pass</span>
    </div>
  );
}

export default function MyBookingsPage() {
  const { user, token, loading: authLoading, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<BookingTab>("upcoming");
  const [tabDirection, setTabDirection] = useState<"forward" | "backward">("forward");
  const [bookings, setBookings] = useState<{
    upcoming: UserBookingItem[];
    past: UserBookingItem[];
    cancelled: UserBookingItem[];
  }>({ upcoming: [], past: [], cancelled: [] });
  const [groups, setGroups] = useState<
    Array<{
      id: string;
      group_reference: string;
      mode: string;
      booking_status: string;
      payment_status: string;
      total_paise: number;
      activities: Array<{
        id: string;
        activity_title: string;
        booking_date: string;
        start_time: string;
        end_time: string;
        fulfilment_status: string;
        qr_token: string | null;
      }>;
    }>
  >([]);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setErrorMsg(null);
    try {
      const storedToken =
        token ||
        (typeof window !== "undefined" ? window.localStorage.getItem("porunai_token") : null);
      const [res, grpRes] = await Promise.all([
        fetch(`${API_BASE}/api/users/me/bookings`, {
          credentials: "include",
          headers: storedToken ? { Authorization: `Bearer ${storedToken}` } : {},
        }),
        fetch(`${API_BASE}/api/users/me/booking-groups`, {
          credentials: "include",
          headers: storedToken ? { Authorization: `Bearer ${storedToken}` } : {},
        }),
      ]);
      if (!res.ok) {
        setErrorMsg("Unable to load bookings from server.");
        setFetching(false);
        return;
      }
      const data = await res.json();
      setBookings({
        upcoming: Array.isArray(data.upcoming) ? data.upcoming : [],
        past: Array.isArray(data.past) ? data.past : [],
        cancelled: Array.isArray(data.cancelled) ? data.cancelled : [],
      });
      if (grpRes.ok) {
        const grpData = await grpRes.json();
        setGroups(Array.isArray(grpData.groups) ? grpData.groups : []);
      }
    } catch {
      setErrorMsg("Could not connect to booking service.");
    } finally {
      setFetching(false);
    }
  }, [user, token]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => {
      void loadBookings();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [user, loadBookings]);

  const handleCancelBooking = async (booking: UserBookingItem) => {
    if (cancellingId) return;
    setCancellingId(booking.id);
    setErrorMsg(null);
    setActionNotice(null);
    try {
      const storedToken =
        token ||
        (typeof window !== "undefined" ? window.localStorage.getItem("porunai_token") : null);
      const res = await fetch(`${API_BASE}/api/bookings/${booking.id}/cancel`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}),
        },
        body: JSON.stringify({ reason: "Cancelled by member from My Bookings" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to cancel booking.");
      } else {
        setActionNotice(
          `Booking ${booking.booking_reference} cancelled (${data.refund_percent}% refund: ₹${data.refund_amount}).`
        );
        await loadBookings();
      }
    } catch {
      setErrorMsg("Could not reach server to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  };

  const activeList = bookings[activeTab];

  if (authLoading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#F5C724]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
        <div className="mx-auto h-14 w-14 rounded-full border border-[#F5C724]/35 bg-[#F5C724]/10 flex items-center justify-center text-[#F5C724]">
          <Ticket className="h-6 w-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Sign in to view your bookings</h1>
        <p className="text-sm text-[#B5C7BF]">
          Access your upcoming slot reservations, past sessions, and One-Time QR entry passes.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal({ ctaLabel: "Continue" })}
          className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-6 py-3 text-sm font-bold text-[#081116] shadow-lg transition cursor-pointer"
        >
          <LogIn className="h-4 w-4" />
          <span>Login with Mobile OTP</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            My Bookings
          </h1>
          <p className="text-sm text-[#B5C7BF]">
            Present your active One-Time QR pass at the club reception or facility gate.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadBookings()}
          disabled={fetching}
          className={`${styles.actionButton} inline-flex items-center gap-2 rounded-full border border-[#F5C724]/35 bg-[#081116]/80 hover:bg-[#122B21] px-4 py-2 text-xs font-semibold text-[#F5C724] cursor-pointer`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${fetching ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Tabs */}
      <div className={styles.tabs} aria-label="Booking categories">
        <span aria-hidden="true" className={styles.tabIndicator}
          style={{ transform: `translateX(${["upcoming", "past", "cancelled"].indexOf(activeTab) * 100}%)` }} />
        {(
          [
            { key: "upcoming", label: "Upcoming", count: bookings.upcoming.length },
            { key: "past", label: "Past", count: bookings.past.length },
            { key: "cancelled", label: "Cancelled", count: bookings.cancelled.length },
          ] as { key: BookingTab; label: string; count: number }[]
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                if (isActive) return;
                const order: BookingTab[] = ["upcoming", "past", "cancelled"];
                setTabDirection(order.indexOf(tab.key) > order.indexOf(activeTab) ? "forward" : "backward");
                setActiveTab(tab.key);
              }}
              className={`${styles.tabButton} inline-flex items-center justify-center gap-2 rounded-full px-2 sm:px-4 py-2.5 text-xs font-bold cursor-pointer ${
                isActive
                  ? "text-[#081116]"
                  : "text-[#B5C7BF] hover:text-white"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                  isActive ? "bg-[#081116]/20 text-[#081116]" : "bg-white/10 text-[#F5C724]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
          {errorMsg}
        </div>
      )}

      {actionNotice && (
        <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200">
          {actionNotice}
        </div>
      )}

      {groups.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5C724]">
            Multi-Activity &amp; Combo Passes
          </h2>
          {groups.map((g) => {
            const isExpanded = expandedGroupId === g.id;
            return (
              <div
                key={g.id}
                className="rounded-3xl border border-[#F5C724]/30 bg-[#081116]/85 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs font-bold text-[#F5C724]">
                      {g.group_reference}
                    </div>
                    <div className="text-xs text-[#B5C7BF]">
                      {g.mode} · {g.booking_status} · ₹{(g.total_paise / 100).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedGroupId(isExpanded ? null : g.id)}
                    className={`${styles.actionButton} rounded-full border border-[#F5C724]/45 px-4 py-1.5 text-xs font-semibold text-[#F5C724] cursor-pointer`}
                  >
                    {isExpanded ? "Hide Activities" : `Expand (${g.activities.length})`}
                  </button>
                </div>

                {isExpanded && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                    {g.activities.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-2xl border border-white/12 bg-[#122B21]/60 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="space-y-1 text-xs">
                          <div className="font-bold text-white">{a.activity_title}</div>
                          <div className="text-[#B5C7BF] tabular-nums">
                            {String(a.booking_date).slice(0, 10)} · {a.start_time} – {a.end_time}
                          </div>
                          <div className="text-[#F5C724] font-semibold">{a.fulfilment_status}</div>
                        </div>
                        {a.qr_token && (
                          <div className="rounded-lg bg-white p-1.5 shrink-0">
                            <QRCodeSVG value={a.qr_token} size={56} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <section key={activeTab} aria-label={`${activeTab} bookings`}
        className={`${styles.viewPanel} ${tabDirection === "backward" ? styles.backward : styles.forward}`}>
      {fetching && activeList.length === 0 ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#F5C724]" />
        </div>
      ) : activeList.length === 0 ? (
        <div className={`${styles.art} ${styles[`art_${activeTab}`]} ${styles.emptyArt} rounded-3xl border border-[#F5C724]/20 bg-[#081116]/75 p-10 text-center space-y-4`}>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">
              No {activeTab} bookings yet
            </h2>
            <p className="text-xs text-[#B5C7BF]">
              Explore Turf, Swimming Pool, Tech Co-Work, or Banquet on Book Now to reserve a slot.
            </p>
          </div>
          <Link
            href="/book-now"
            className={`${styles.actionButton} inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116]`}
          >
            Book a Slot
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {activeList.map((b) => {
            const dateLabel = String(b.booking_date).slice(0, 10);
            const hasActiveQr =
              Boolean(b.qr_token) &&
              b.qr_status === "ACTIVE" &&
              b.booking_status === "CONFIRMED";

            return (
              <BookingDepthCard
                key={b.id}
                category={activeTab}
                className={`${styles.ticket} ${styles.art} ${styles[`art_${activeTab}`]} ${styles[activeTab]} rounded-3xl border border-[#F5C724]/25 bg-gradient-to-br from-[#122B21]/90 via-[#0b1b14]/95 to-[#081116] p-5 sm:p-6 flex flex-col sm:flex-row items-stretch justify-between gap-5 shadow-xl`}
              >
                {activeTab === "upcoming" && b.booking_status === "CONFIRMED" && <span className={styles.shimmer} aria-hidden="true" />}
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#F5C724]">
                      {b.booking_reference}
                    </span>
                    {b.source && (
                      <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-[#B5C7BF]">
                        {b.source}
                      </span>
                    )}
                    {b.external_booking_id && (
                      <span className="font-mono text-[10px] text-[#FED93C]">
                        PlaySpots #{b.external_booking_id}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        b.booking_status === "CONFIRMED"
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                          : b.booking_status === "CANCELLED"
                          ? "bg-rose-500/15 text-rose-300 border border-rose-400/30"
                          : "bg-amber-500/15 text-amber-300 border border-amber-400/30"
                      }`}
                    >
                      {b.booking_status === "CONFIRMED" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {b.booking_status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white capitalize">
                      {b.service_slug === "turf"
                        ? `Porunai Turf${b.sport_slug ? ` · ${b.sport_slug}` : ""}`
                        : `${b.service_slug}${b.resource_name ? ` · ${b.resource_name}` : ""}`}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#B5C7BF]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#F5C724]" />
                        {dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#F5C724]" />
                        {b.start_time} – {b.end_time}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#B5C7BF]">
                      Guests: <strong className="text-white">{b.guest_count}</strong>
                      {b.booking_status === "CANCELLED" && Number(b.refund_amount || 0) > 0 && (
                        <span className="ml-2 text-emerald-300">
                          · Refund ₹{Number(b.refund_amount).toLocaleString("en-IN")} ({b.refund_status})
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-3">
                      {activeTab === "upcoming" &&
                        (b.booking_status === "CONFIRMED" || b.booking_status === "PENDING") && (
                          <button
                            type="button"
                            disabled={cancellingId === b.id}
                            onClick={() => void handleCancelBooking(b)}
                            className={`${styles.actionButton} rounded-full border border-rose-400/35 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1 text-[11px] font-bold text-rose-200 cursor-pointer disabled:opacity-50`}
                          >
                            {cancellingId === b.id ? "Cancelling..." : "Cancel Booking"}
                          </button>
                        )}
                      <span className="text-sm font-extrabold text-[#F5C724] tabular-nums">
                        ₹{Number(b.total_amount).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>

                {b.qr_token && <BookingQrPass token={b.qr_token} active={hasActiveQr} status={b.qr_status} />}
              </BookingDepthCard>
            );
          })}
        </div>
      )}
      </section>
    </div>
  );
}
