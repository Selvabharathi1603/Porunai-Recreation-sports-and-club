"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import type { TvStatusPayload, TvTurfSlot, TvPoolSession } from "@/types/tv";
import styles from "./AvailabilityBoard.module.css";

type Slot = TvTurfSlot | TvPoolSession;

function Schedule({ title, slots, live, closed, pool = false }: {
  title: string; slots?: Slot[]; live: boolean; closed?: boolean; pool?: boolean;
}) {
  const current = slots?.find(slot => slot.isOngoing);
  return <section className={styles.panel}>
    <div className={styles.panelHeading}>
      <h2>{title}</h2>
      {live && slots && <span>{slots.filter(s => s.status === "AVAILABLE").length} available {pool ? "sessions" : "slots"}</span>}
    </div>
    {!live ? <p className={styles.empty}>Coming soon</p>
      : closed ? <p className={styles.empty}>Closed today</p>
        : !slots ? <p className={styles.empty}>Loading schedule…</p>
          : !slots.length ? <p className={styles.empty}>No remaining slots today</p>
            : <>
              {current && <div className={styles.current}>
                <span>Now · {current.label}</span>
                <strong>{current.remainingMins ? `${current.remainingMins} min left` : "In progress"}</strong>
              </div>}
              <ul className={`${styles.slots} ${pool ? "" : styles.turfSlots}`}>
                {slots.filter(slot => !slot.isOngoing).map(slot => <li key={slot.startTime} className={styles.slot} data-status={slot.status}>
                  <span>{slot.label.replace(/\b0(?=\d:)/g, "")}</span>
                  <strong>{pool && "openSpots" in slot && slot.status === "AVAILABLE" ? `${slot.openSpots} spots left`
                    : slot.status === "HELD" ? "On hold" : slot.status.charAt(0) + slot.status.slice(1).toLowerCase()}</strong>
                </li>)}
              </ul>
            </>}
  </section>;
}

export default function AvailabilityBoard({ data, reconnecting, clockLabel, bookingUrl, retry }: {
  data: TvStatusPayload | null; reconnecting: boolean; clockLabel: string; bookingUrl: string; retry: () => Promise<void>;
}) {
  return <main className={styles.page}>
    <div className={styles.container}>
      <Link className={styles.back} href="/">Back to home</Link>
      <header className={styles.header}>
        <div><h1>Check Availability</h1>
          <p>Explore today’s turf and pool timings before booking.</p></div>
        <div className={styles.live}><span data-offline={reconnecting || !data} />
          {reconnecting ? "Reconnecting" : data ? "Live schedule" : "Connecting"}
          {clockLabel && <small>{clockLabel} IST</small>}</div>
      </header>
      {reconnecting && <div className={styles.warning} role="status">Schedule connection interrupted. <button onClick={() => void retry()}>Retry</button></div>}
      <div className={styles.layout}>
        <div className={styles.schedules}>
          <Schedule title={data?.turf.arenaName || "Porunai Turf"} slots={data?.turf.slots}
            live={data?.config.services.turf.mode !== "COMING_SOON"} closed={data?.turf.closed} />
          <Schedule title="Swimming Pool" slots={data?.pool.sessions} pool live={data?.config.services.pool.mode !== "COMING_SOON"} />
        </div>
        <aside className={styles.booking}>
          <h2>Ready to book?</h2>
          <p>Scan the QR to open the booking page on your phone.</p>
          {bookingUrl && <QRCodeSVG value={bookingUrl} size={240} marginSize={4} level="M" aria-label="QR code for booking page" />}
          <Link className={styles.book} href="/book-now">Book Now</Link>
        </aside>
      </div>
      <p className={styles.note}>Availability updates automatically. Your slot is confirmed when you complete the booking process.</p>
    </div>
  </main>;
}
