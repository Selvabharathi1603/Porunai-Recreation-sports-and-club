"use client";

import Image from "next/image";
import Link from "next/link";
import type { TvPoolSession, TvSlotStatus, TvStatusPayload, TvTurfSlot } from "@/types/tv";
import styles from "./AvailabilityBoard.module.css";

type Slot = TvTurfSlot | TvPoolSession;

const slotLabels: Record<TvSlotStatus, string> = {
  AVAILABLE: "Available",
  BOOKED: "Booked",
  HELD: "On hold",
  CLOSED: "Closed",
  ONGOING: "In progress",
};

function slotState(slot: Slot): TvSlotStatus {
  if (slot.status !== "ONGOING") return slot.status;
  if ("openSpots" in slot) return slot.openSpots === 0 ? "BOOKED" : "ONGOING";
  return slot.bookingState && slot.bookingState !== "AVAILABLE" ? slot.bookingState : "ONGOING";
}

function SlotList({ slots, label }: { slots: Slot[]; label: string }) {
  return (
    <ul className={styles.slots} aria-label={label}>
      {slots.map((slot) => {
        const state = slotState(slot);
        const detail = state === "AVAILABLE" && "openSpots" in slot
          ? `${slot.openSpots} ${slot.openSpots === 1 ? "spot" : "spots"} left`
          : state === "ONGOING" && slot.remainingMins
            ? `${slot.remainingMins} min left`
            : slotLabels[state];

        return (
          <li key={slot.startTime} data-state={state}>
            <span>{slot.isOngoing && "Now · "}{slot.label.replace(/\b0(?=\d:)/g, "")}</span>
            <strong>{detail}</strong>
          </li>
        );
      })}
    </ul>
  );
}

function Schedule({
  facility,
  title,
  slots,
  live,
  closed,
}: {
  facility: "turf" | "pool";
  title: string;
  slots?: Slot[];
  live: boolean;
  closed?: boolean;
}) {
  const visibleSlots = live && !closed ? slots : undefined;
  const remainingSlots = visibleSlots?.slice(3) ?? [];
  const available = visibleSlots?.filter((slot) => slot.status === "AVAILABLE" && !slot.isOngoing).length;
  const unit = facility === "pool" ? "session" : "slot";

  return (
    <section id={`${facility}-schedule`} className={styles.card} data-facility={facility}>
      <div className={styles.cardBody}>
        <header className={styles.cardHeading}>
          <h2>{title}</h2>
          {available !== undefined && <p>{available} {unit}{available === 1 ? "" : "s"} available</p>}
        </header>
        {visibleSlots?.length ? (
          <SlotList slots={visibleSlots.slice(0, 3)} label={`${title} times`} />
        ) : (
          <p className={styles.empty}>
            {!live ? "Coming soon" : closed ? "Closed today" : !slots ? "Loading schedule…" : `No remaining ${unit}s today`}
          </p>
        )}
        {remainingSlots.length > 0 && (
          <details className={styles.more}>
            <summary>
              <span>Show {remainingSlots.length} more {remainingSlots.length === 1 ? "time" : "times"}</span>
              <span>Hide extra times</span>
            </summary>
            <SlotList slots={remainingSlots} label={`More ${title.toLowerCase()} times`} />
          </details>
        )}
      </div>
      <div className={styles.model}>
        <Image
          src={`/home-availability/${facility}-model.webp`}
          alt=""
          fill
          sizes="(max-width: 700px) 94vw, (max-width: 1280px) 48vw, 590px"
        />
      </div>
    </section>
  );
}

export default function AvailabilityBoard({ data, reconnecting, clockLabel, retry }: {
  data: TvStatusPayload | null;
  reconnecting: boolean;
  clockLabel: string;
  retry: () => Promise<void>;
}) {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link className={styles.back} href="/">Back to home</Link>
        <header className={styles.header}>
          <div>
            <h1>Check Availability</h1>
            <p>Today’s turf slots and swimming pool sessions.</p>
          </div>
          <div className={styles.live}>
            <span data-offline={reconnecting || !data} />
            {reconnecting ? "Reconnecting" : data ? "Live schedule" : "Connecting"}
            {clockLabel && <small>{clockLabel} IST</small>}
          </div>
        </header>
        {reconnecting && (
          <div className={styles.warning} role="status">
            Schedule connection interrupted. <button onClick={() => void retry()}>Retry</button>
          </div>
        )}
        <div className={styles.actions}>
          <Link className={styles.book} href="/book-now">Book Now</Link>
        </div>
        <div className={styles.schedules}>
          <Schedule
            facility="turf"
            title={data?.turf.arenaName || "Sports Turf"}
            slots={data?.turf.slots}
            live={data?.config.services.turf.mode !== "COMING_SOON"}
            closed={data?.turf.closed}
          />
          <Schedule
            facility="pool"
            title="Swimming Pool"
            slots={data?.pool.sessions}
            live={data?.config.services.pool.mode !== "COMING_SOON"}
          />
        </div>
        <p className={styles.note}>Availability updates automatically. Your slot is confirmed when you complete the booking process.</p>
      </div>
    </main>
  );
}
