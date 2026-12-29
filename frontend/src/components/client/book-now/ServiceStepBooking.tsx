"use client";
import { FacilityAction } from "../facility-launch/FacilityLaunch";

import React, { useEffect, useMemo, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import {
  BookNowServiceInfo,
  ItineraryDraftItem,
  formatPaise,
} from "@/types/bookNow";
import s from "./Planner.module.css";

export interface BookNowSlotOption {
  resource_id?: string;
  start_time: string;
  end_time: string;
  label: string;
  available: boolean;
  reason?: string | null;
  price_paise?: number;
  remaining?: number;
}

type WizardStep = "option" | "datetime" | "review";
type PeriodKey = "morning" | "afternoon" | "evening" | "night";

const OCCASION_PRESETS = [
  "Birthday Celebration",
  "Corporate Offsite",
  "Family Reunion",
  "Sports Screening",
  "Private Dinner",
];

const PERIODS: Array<{ key: PeriodKey; label: string; minStart: number; maxStart: number }> = [
  { key: "morning", label: "MORNING", minStart: 0, maxStart: 12 * 60 },
  { key: "afternoon", label: "AFTERNOON", minStart: 12 * 60, maxStart: 17 * 60 },
  { key: "evening", label: "EVENING", minStart: 17 * 60, maxStart: 21 * 60 },
  { key: "night", label: "LATE NIGHT", minStart: 21 * 60, maxStart: 24 * 60 },
];

export function parseTimeMins(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function formatShortDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function addDaysIso(baseIso: string, offset: number): string {
  const d = new Date(`${baseIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

function pillDateParts(iso: string, today: string) {
  const d = new Date(`${iso}T12:00:00`);
  const top =
    iso === today
      ? "TODAY"
      : iso === addDaysIso(today, 1)
        ? "TOMORROW"
        : d.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase();
  const main = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return { top, main };
}

function periodForStart(startMins: number): PeriodKey {
  if (startMins < 12 * 60) return "morning";
  if (startMins < 17 * 60) return "afternoon";
  if (startMins < 21 * 60) return "evening";
  return "night";
}

interface ServiceStepBookingProps {
  service: BookNowServiceInfo;
  today: string;
  initial?: Partial<ItineraryDraftItem>;
  submitLabel?: string;
  busy?: boolean;
  externalError?: string;
  onComplete: (item: ItineraryDraftItem) => void;
}

/**
 * Turf-style 3-step booking wizard (Option -> Date & Time with Timeline & Accordions -> Review)
 * shared by both the Book Now single-service side drawer and the Build Your Own planner.
 */
export default function ServiceStepBooking({
  service,
  today,
  initial,
  submitLabel,
  busy = false,
  externalError = "",
  onComplete,
}: ServiceStepBookingProps) {
  const [step, setStep] = useState<WizardStep>(initial?.booking_date ? "datetime" : "option");
  const [date, setDate] = useState(initial?.booking_date || today);
  const [count, setCount] = useState(initial?.participant_count || 1);
  const [resource, setResource] = useState(initial?.resource_id || service.resources?.[0]?.id || "");
  const [sport, setSport] = useState(initial?.sport_slug || service.sports?.[0]?.slug || "");
  const [occasion, setOccasion] = useState(initial?.occasion || "");
  const [time, setTime] = useState(initial?.start_time || "");
  const [openPeriods, setOpenPeriods] = useState<Record<PeriodKey, boolean>>({
    morning: true,
    afternoon: false,
    evening: true,
    night: false,
  });

  const [slots, setSlots] = useState<BookNowSlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState("");
  const [unavailableReason, setUnavailableReason] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const maxGuests = service.maxGuests || 50;
  const maxDate = addDaysIso(today, service.horizonDays);
  const quickDates = useMemo(
    () => Array.from({ length: Math.min(7, service.horizonDays + 1) }, (_, i) => addDaysIso(today, i)),
    [today, service.horizonDays]
  );
  const valid = date >= today && date <= maxDate && Number.isInteger(count) && count >= 1 && count <= maxGuests;

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadingSlots(true);
      setSlotError("");
      setUnavailableReason("");
      try {
        const res = await fetch(`${API_BASE_URL}/api/book-now/availability`, {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            service_slug: service.slug,
            date,
            resource_id: resource || undefined,
            participant_count: count,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        if (!res.ok) throw new Error(json.error || "Could not load availability.");
        const list: BookNowSlotOption[] = Array.isArray(json.slots) ? json.slots : [];
        setSlots(list);
        setUnavailableReason(json.reason || "");
      } catch (err) {
        if (!controller.signal.aborted) {
          setSlots([]);
          setSlotError(err instanceof Error ? err.message : "Could not check availability.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingSlots(false);
      }
    }, 100);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [service.slug, date, resource, count, valid, retryCount]);

  const availableSlots = useMemo(() => slots.filter((sl) => sl.available), [slots]);
  const selectedSlot = useMemo(
    () => availableSlots.find((sl) => sl.start_time === time) || null,
    [availableSlots, time]
  );

  const groupedPeriods = useMemo(() => {
    return PERIODS.map((p) => {
      const items = slots.filter((sl) => periodForStart(parseTimeMins(sl.start_time)) === p.key);
      const openCount = items.filter((sl) => sl.available).length;
      return { ...p, items, openCount };
    }).filter((p) => p.items.length > 0);
  }, [slots]);

  const step1Label =
    service.slug === "turf"
      ? "1. Select Sport"
      : service.slug === "pool"
        ? "1. Pool & Swimmers"
        : service.slug === "banquet"
          ? "1. Hall & Guests"
          : "1. Space & Seats";

  const steps: Array<{ id: WizardStep; label: string; done: boolean }> = [
    { id: "option", label: step1Label, done: step !== "option" },
    { id: "datetime", label: "2. Date & Time", done: step === "review" && !!selectedSlot },
    { id: "review", label: "3. Review", done: false },
  ];

  const selectedDetail =
    service.slug === "turf"
      ? service.sports?.find((x) => x.slug === sport)?.name_en
      : service.resources?.find((r) => r.id === resource)?.name;

  const durationMins = selectedSlot
    ? (parseTimeMins(selectedSlot.end_time) - parseTimeMins(selectedSlot.start_time) + 1440) % 1440
    : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "option") {
      setStep("datetime");
      return;
    }
    if (step === "datetime") {
      if (selectedSlot) setStep("review");
      return;
    }
    if (!valid || !selectedSlot || busy) return;
    onComplete({
      clientId: initial?.clientId || crypto.randomUUID(),
      service_slug: service.slug,
      title: service.name,
      booking_date: date,
      participant_count: count,
      start_time: selectedSlot.start_time,
      end_time: selectedSlot.end_time,
      duration_mins: durationMins,
      resource_id: selectedSlot.resource_id || resource || undefined,
      sport_slug: service.slug === "turf" ? sport || undefined : undefined,
      occasion: service.slug === "banquet" ? occasion.trim() || undefined : undefined,
    });
  };

  return (
    <form className={s.options} onSubmit={handleSubmit}>
      {/* Turf-style 3-step top progress bar */}
      <div className={s.wizardBar} role="tablist" aria-label="Booking steps">
        {steps.map((st) => {
          const disabled = st.id === "review" && (!selectedSlot || !valid);
          return (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={step === st.id}
              disabled={disabled}
              className={s.wizardTab}
              data-active={step === st.id}
              data-done={st.done}
              onClick={() => {
                if (!disabled) setStep(st.id);
              }}
            >
              <span>{st.done ? "✓ " : ""}{st.label}</span>
            </button>
          );
        })}
      </div>

      {/* STEP 1 — Option & Group Size */}
      {step === "option" && (
        <div className={s.wizardBody}>
          {service.slug === "turf" && !!service.sports?.length && (
            <div className={s.group}>
              <span className={s.groupLabel}>Select Sport</span>
              <div className={s.optionCardGrid} role="radiogroup" aria-label="Sport">
                {service.sports.map((x) => (
                  <button
                    key={x.slug}
                    type="button"
                    role="radio"
                    aria-checked={sport === x.slug}
                    className={s.choicePill}
                    data-active={sport === x.slug}
                    onClick={() => setSport(x.slug)}
                  >
                    <strong>{x.name_en}</strong>
                    {x.format_label && <small>{x.format_label}</small>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {service.slug !== "turf" && !!service.resources?.length && (
            <div className={s.group}>
              <span className={s.groupLabel}>
                {service.slug === "pool"
                  ? "Select Pool Area"
                  : service.slug === "banquet"
                    ? "Select Hall / Venue"
                    : "Select Workspace"}
              </span>
              <div className={s.optionCardGrid} role="radiogroup" aria-label="Space">
                {service.resources.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    role="radio"
                    aria-checked={resource === r.id}
                    className={s.choicePill}
                    data-active={resource === r.id}
                    onClick={() => {
                      setResource(r.id);
                      setTime("");
                    }}
                  >
                    <strong>{r.name}</strong>
                    {r.capacity > 0 && <small>Capacity: {r.capacity}</small>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {service.slug === "banquet" && (
            <div className={s.group}>
              <span className={s.groupLabel}>Occasion</span>
              <div className={s.pillRow}>
                {OCCASION_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={s.miniPill}
                    data-active={occasion === p}
                    onClick={() => setOccasion(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <input
                value={occasion}
                maxLength={100}
                placeholder="Or type custom occasion (e.g. Engagement, Team Dinner)…"
                onChange={(e) => setOccasion(e.target.value)}
              />
            </div>
          )}

          <div className={s.group}>
            <span className={s.groupLabel}>
              {service.slug === "banquet"
                ? `Guests (1–${maxGuests})`
                : service.slug === "pool"
                  ? `Swimmers (1–${maxGuests})`
                  : `Group size (1–${maxGuests})`}
            </span>
            <div className={s.stepper}>
              <button
                type="button"
                aria-label="Decrease count"
                disabled={count <= 1}
                onClick={() => {
                  setCount((c) => Math.max(1, c - 1));
                  setTime("");
                }}
              >
                −
              </button>
              <input
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={maxGuests}
                value={count}
                onChange={(e) => {
                  const n = Math.max(1, Math.min(maxGuests, Number(e.target.value) || 1));
                  setCount(n);
                  setTime("");
                }}
                aria-label="Number of people"
              />
              <button
                type="button"
                aria-label="Increase count"
                disabled={count >= maxGuests}
                onClick={() => {
                  setCount((c) => Math.min(maxGuests, c + 1));
                  setTime("");
                }}
              >
                +
              </button>
            </div>
          </div>

          <div className={s.wizardNav}>
            <button type="submit" className={s.primary}>
              Continue
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 — Date Strip + Interactive Availability Timeline + Time-of-Day Accordions */}
      {step === "datetime" && (
        <div className={s.wizardBody}>
          <div className={s.group}>
            <div className={s.groupHeader}>
              <span className={s.groupLabel}>
                {selectedDetail ? `${selectedDetail} · Date & Time` : "Date & Time"}
              </span>
              <label className={s.moreDates}>
                <span>Choose Date</span>
                <input
                  type="date"
                  required
                  min={today}
                  max={maxDate}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setTime("");
                  }}
                  aria-label="Choose custom date"
                />
              </label>
            </div>

            <div className={s.dateStrip} role="radiogroup" aria-label="Date">
              {quickDates.map((iso) => {
                const parts = pillDateParts(iso, today);
                return (
                  <button
                    key={iso}
                    type="button"
                    role="radio"
                    aria-checked={date === iso}
                    className={s.datePill}
                    data-active={date === iso}
                    onClick={() => {
                      setDate(iso);
                      setTime("");
                    }}
                  >
                    <small>{parts.top}</small>
                    <strong>{parts.main}</strong>
                    <span className={s.dateOpen}>● Open</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Availability Timeline */}
          {!!slots.length && (
            <div className={s.timelineBox}>
              <div className={s.timelineHeader}>
                <span className={s.groupLabel}>Interactive Availability Timeline</span>
                <div className={s.legend}>
                  <span><i className={s.dotOpen} /> Open</span>
                  <span><i className={s.dotSelected} /> Selected</span>
                  <span><i className={s.dotBooked} /> Booked</span>
                </div>
              </div>
              <div className={s.timelineBar} role="list" aria-label="Availability timeline">
                {slots.map((sl) => {
                  const active = sl.available && time === sl.start_time;
                  return (
                    <button
                      key={`tl-${sl.start_time}`}
                      type="button"
                      disabled={!sl.available}
                      title={`${sl.label}${sl.available ? "" : ` (${sl.reason || "Booked"})`}`}
                      className={s.timelineSegment}
                      data-available={sl.available}
                      data-active={active}
                      onClick={() => {
                        if (sl.available) setTime(sl.start_time);
                      }}
                    />
                  );
                })}
              </div>
              <div className={s.timelineTicks}>
                <span>{slots[0]?.label.split("–")[0]?.trim()}</span>
                <span>{slots[Math.floor(slots.length / 2)]?.label.split("–")[0]?.trim()}</span>
                <span>{slots[slots.length - 1]?.label.split("–")[1]?.trim() || slots[slots.length - 1]?.label}</span>
              </div>
            </div>
          )}

          {/* Time-of-Day Accordions */}
          <div className={s.group}>
            <div className={s.groupHeader}>
              <span className={s.groupLabel}>Tap a time slot to select · IST</span>
              {!!availableSlots.length && <span className={s.slotCount}>{availableSlots.length} open</span>}
            </div>

            {!valid ? (
              <p className={s.statusMsg}>Choose a valid date and group size (1–{maxGuests}).</p>
            ) : slotError ? (
              <p className={s.statusMsg} role="alert">
                {slotError}{" "}
                <button type="button" onClick={() => setRetryCount((n) => n + 1)}>
                  Retry
                </button>
              </p>
            ) : loadingSlots ? (
              <p className={s.statusMsg} role="status">Checking live availability…</p>
            ) : !availableSlots.length ? (
              <p className={s.statusMsg}>{unavailableReason || "No slots available. Try another date or group size."}</p>
            ) : (
              <div className={s.periodList}>
                {groupedPeriods.map((period) => {
                  const isOpen = openPeriods[period.key];
                  return (
                    <div key={period.key} className={s.periodCard}>
                      <button
                        type="button"
                        className={s.periodToggle}
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenPeriods((prev) => ({ ...prev, [period.key]: !prev[period.key] }))
                        }
                      >
                        <span>
                          <strong>{period.label}</strong>
                          <small> · {period.openCount} {period.openCount === 1 ? "slot" : "slots"} available</small>
                        </span>
                        <span className={s.chevron}>{isOpen ? "▴" : "▾"}</span>
                      </button>

                      {isOpen && (
                        <div className={s.slotGrid} role="radiogroup" aria-label={`${period.label} slots`}>
                          {period.items.map((x) => {
                            const selected = x.available && time === x.start_time;
                            return (
                              <button
                                key={x.start_time}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                disabled={!x.available}
                                className={s.slotCard}
                                data-active={selected}
                                data-unavailable={!x.available}
                                onClick={() => {
                                  if (x.available) setTime(x.start_time);
                                }}
                              >
                                <strong className={s.slotTime}>{x.label}</strong>
                                <span className={s.slotMeta}>
                                  {x.available ? (
                                    <>
                                      {x.price_paise != null && (
                                        <span className={s.slotPrice}>{formatPaise(x.price_paise)}</span>
                                      )}
                                      {typeof x.remaining === "number" && (
                                        <span className={s.slotRemaining}>{x.remaining} left</span>
                                      )}
                                    </>
                                  ) : (
                                    <span className={s.slotReason}>{x.reason || "Booked"}</span>
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={s.wizardNav}>
            <button type="button" className={s.secondary} onClick={() => setStep("option")}>
              ← Back
            </button>
            <button type="submit" className={s.primary} disabled={!selectedSlot || !valid}>
              Continue
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 — Review & Confirm */}
      {step === "review" && selectedSlot && (
        <div className={s.wizardBody}>
          <div className={s.reviewBox}>
            <div className={s.reviewRow}><span>Service</span><strong>{service.name}</strong></div>
            {selectedDetail && (
              <div className={s.reviewRow}>
                <span>{service.slug === "turf" ? "Sport" : "Space"}</span>
                <strong>{selectedDetail}</strong>
              </div>
            )}
            {service.slug === "banquet" && occasion.trim() && (
              <div className={s.reviewRow}><span>Occasion</span><strong>{occasion.trim()}</strong></div>
            )}
            <div className={s.reviewRow}><span>Date</span><strong>{formatShortDate(date)}</strong></div>
            <div className={s.reviewRow}><span>Time · IST</span><strong>{selectedSlot.label} ({durationMins} min)</strong></div>
            <div className={s.reviewRow}><span>Group size</span><strong>{count} {count === 1 ? "person" : "people"}</strong></div>
            <div className={s.reviewRow}>
              <span>Estimated price</span>
              <strong className={s.reviewPrice}>
                {service.capability === "ENQUIRY_ONLY"
                  ? "Enquiry"
                  : selectedSlot.price_paise != null
                    ? formatPaise(selectedSlot.price_paise)
                    : "Calculated at checkout"}
              </strong>
            </div>
          </div>

          {externalError && <p className={s.statusMsg} role="alert">{externalError}</p>}

          <div className={s.wizardNav}>
            <button type="button" className={s.secondary} onClick={() => setStep("datetime")}>
              ← Back
            </button>
            <FacilityAction facility={service.slug} type="submit" className={s.primary} disabled={busy}>
              {busy
                ? "Checking price…"
                : submitLabel || (initial?.booking_date ? "Save changes" : service.capability === "ENQUIRY_ONLY" ? "Add enquiry" : "Continue")}
            </FacilityAction>
          </div>
        </div>
      )}
    </form>
  );
}
