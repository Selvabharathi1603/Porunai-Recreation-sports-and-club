import { useEffect, useRef, useState } from "react";
import { Sheet, request } from "./Kit";
import styles from "./DashboardOperations.module.css";

export type DashboardBooking = {
  id: string;
  reference: string;
  facility: string;
  day: string;
  starts: string;
  ends: string;
  end_at: string | null;
  status: "PENDING" | "CONFIRMED" | "CHECKED_IN";
  customer_name: string;
  guest_count: number;
  resource: string;
};

const facilities = [
  { id: "turf", title: "Sports Turf" },
  { id: "pool", title: "Swimming Pool" },
] as const;

const statusLabels: Record<DashboardBooking["status"], string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked in",
};

const facilityNames: Record<string, string> = {
  turf: "Sports Turf",
  pool: "Swimming Pool",
  cowork: "Co-working",
  coworking: "Co-working",
  banquet: "Banquet Hall",
};

function clockMinutes(value: string) {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
}

export function clockLabel(value: string) {
  const minutes = clockMinutes(value);
  if (!Number.isFinite(minutes)) return value;
  const hour = Math.floor(minutes / 60) % 24;
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

export function endTime(booking: DashboardBooking) {
  if (booking.end_at) return Date.parse(booking.end_at);
  const start = clockMinutes(booking.starts);
  const end = clockMinutes(booking.ends);
  return Date.parse(`${booking.day}T00:00:00+05:30`) + (end <= start ? end + 1440 : end) * 60_000;
}

function guestLabel(count: number) {
  return `${count} ${count === 1 ? "guest" : "guests"}`;
}

export default function DashboardOperations({
  bookings,
  unavailable,
  canCheckIn,
  onOpenGate,
  onOpenCalendar,
  onCheckedIn,
}: {
  bookings?: DashboardBooking[];
  unavailable: boolean;
  canCheckIn: boolean;
  onOpenGate: () => void;
  onOpenCalendar?: () => void;
  onCheckedIn: () => void;
}) {
  const [facility, setFacility] = useState<(typeof facilities)[number]["id"]>("turf");
  const [selectedId, setSelectedId] = useState<string>();
  const [confirming, setConfirming] = useState<DashboardBooking>();
  const [checkedIn, setCheckedIn] = useState<Set<string>>(() => new Set());
  const [lastCheckIn, setLastCheckIn] = useState<DashboardBooking>();
  const [now, setNow] = useState(() => Date.now());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const lane = bookings?.filter((booking) => booking.facility === facility) ?? [];
  const selected = lane.find((booking) => booking.id === selectedId);
  const next = bookings?.find((booking) =>
    booking.status === "CONFIRMED" && !checkedIn.has(booking.id) && endTime(booking) > now,
  );
  const status = (booking: DashboardBooking) =>
    checkedIn.has(booking.id) ? "CHECKED_IN" : booking.status;

  async function confirmCheckIn() {
    if (!confirming || !canCheckIn || inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError("");
    try {
      const response = await request("gate/check-in", { booking_id: confirming.id });
      if (response?.booking?.booking_status !== "CHECKED_IN") {
        throw new Error("Check-in could not be confirmed. Check the gate desk before trying again.");
      }
      setCheckedIn((current) => new Set(current).add(confirming.id));
      setLastCheckIn(confirming);
      setConfirming(undefined);
      onCheckedIn();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Check-in failed.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <div className={styles.operations}>
      <section className={styles.schedule} aria-labelledby="dashboard-bookings-heading">
        <div className={styles.heading}>
          <h2 id="dashboard-bookings-heading">Today’s Bookings</h2>
          {onOpenCalendar && <button type="button" onClick={onOpenCalendar}>Open calendar</button>}
        </div>
        <div className={styles.filters} role="group" aria-label="Booking facility">
          {facilities.map(({ id, title }) => (
            <button
              key={id}
              type="button"
              aria-pressed={facility === id}
              onClick={() => { setFacility(id); setSelectedId(undefined); }}
            >
              {title}
            </button>
          ))}
        </div>
        {!bookings ? <p>{unavailable ? "Today’s bookings could not be loaded." : "Loading today’s bookings…"}</p> : lane.length ? (
          <ol className={styles.timeline} data-facility={facility} aria-label="Bookings by start time">
            {lane.map((booking) => (
              <li key={booking.id}>
                <button
                  type="button"
                  className={styles.slot}
                  data-selected={selectedId === booking.id}
                  data-status={status(booking)}
                  aria-expanded={selectedId === booking.id}
                  aria-controls={selectedId === booking.id ? "dashboard-slot-details" : undefined}
                  onClick={() => setSelectedId(selectedId === booking.id ? undefined : booking.id)}
                >
                  <strong>{clockLabel(booking.starts)}</strong>
                  <span>{statusLabels[status(booking)]}</span>
                </button>
              </li>
            ))}
          </ol>
        ) : <p>No {facility === "pool" ? "pool sessions" : "turf bookings"} for today.</p>}
        {selected && (
          <div key={selected.id} id="dashboard-slot-details" className={styles.details}>
            <div>
              <strong>{selected.customer_name}</strong>
              <small>{selected.reference} · {selected.resource}</small>
            </div>
            <div>
              <strong>{clockLabel(selected.starts)} – {clockLabel(selected.ends)}</strong>
              <small>{guestLabel(selected.guest_count)}</small>
            </div>
          </div>
        )}
      </section>

      <section className={styles.checkIn} aria-labelledby="dashboard-check-in-heading">
        <div className={styles.heading}>
          <h2 id="dashboard-check-in-heading">Next Check-In</h2>
          {canCheckIn && <button type="button" onClick={onOpenGate}>Open gate desk</button>}
        </div>
        {lastCheckIn && (
          <div key={lastCheckIn.id} className={styles.receipt} role="status">
            <b className={styles.stamp}>Checked in</b>
            <span>{lastCheckIn.customer_name}</span>
          </div>
        )}
        {next ? (
          <div key={next.id} className={styles.pass}>
            <div className={styles.passInfo}>
              <strong>{next.customer_name}</strong>
              <small>{facilityNames[next.facility] || next.resource} · {guestLabel(next.guest_count)}</small>
            </div>
            <div className={styles.stub}>
              <div><strong>{clockLabel(next.starts)}</strong><small>{next.reference}</small></div>
              {canCheckIn && (
                <button type="button" className="primary" onClick={() => { setError(""); setConfirming(next); }}>
                  Check in
                </button>
              )}
            </div>
          </div>
        ) : <p>{bookings ? "No confirmed arrivals ahead today." : unavailable ? "Arrivals could not be loaded." : "Loading arrivals…"}</p>}
      </section>

      {confirming && (
        <Sheet title="Confirm check-in" busy={pending} close={() => { if (!inFlight.current) setConfirming(undefined); }}>
          <p><strong>{confirming.customer_name}</strong> · {confirming.reference}</p>
          <p>{confirming.resource} · {clockLabel(confirming.starts)} · {guestLabel(confirming.guest_count)}</p>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <button type="button" className="primary" disabled={pending} onClick={() => void confirmCheckIn()}>
            {pending ? "Checking in…" : "Confirm check-in"}
          </button>
        </Sheet>
      )}
    </div>
  );
}
