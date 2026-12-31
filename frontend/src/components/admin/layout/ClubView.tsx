import Image from "next/image";
import { useEffect, useState } from "react";
import { clockLabel, endTime, type DashboardBooking } from "./DashboardOperations";
import type { Go } from "./registry";
import styles from "./ClubView.module.css";

import { places } from "./facilityArt";

export default function ClubView({ schedule, enquiries, unavailable, go, has }: {
  schedule?: DashboardBooking[];
  enquiries?: number;
  unavailable: boolean;
  go: Go;
  has: (module: string) => boolean;
}) {
  const [choice, select] = useState<string>("turf");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const allowed = places.filter((place) => has(place.id));
  const current = allowed.find((place) => place.id === choice) ?? allowed[0];
  if (!current) return null;
  const rows = schedule?.filter((row) =>
    row.facility === current.id || (current.id === "cowork" && row.facility === "coworking"));
  const next = rows?.find((row) => row.status === "CONFIRMED" && endTime(row) > now);
  const pending = unavailable ? "Unavailable" : "Loading…";
  return (
    <section className={styles.club} aria-label="Club view" data-admin-reveal>
      <div className={styles.atlas}>
        <h2>Club view</h2>
        <div className={styles.mobileModel} key={current.id} aria-hidden="true">
          <Image src={current.image} alt="" width={320} height={200} unoptimized />
        </div>
        <div className={styles.places} role="group" aria-label="Choose a facility">
          {allowed.map((place) => (
            <button type="button" className={styles.place} data-place={place.id} key={place.id}
              aria-label={place.title} aria-pressed={place.id === current.id} onClick={() => select(place.id)}>
              <Image src={place.image} alt="" width={200} height={120} unoptimized />
              <span>{place.short}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={styles.detail} key={current.id} aria-live="polite">
        <h3>{current.title}</h3>
        {current.id === "cafe" ? <p>Visit the café panel to manage its menu.</p> : <dl>
          <div><dt>Today’s active bookings</dt><dd>{unavailable || !rows ? pending : rows.length + (schedule?.length === 200 ? "+" : "")}</dd></div>
          <div><dt>Next check-in</dt><dd>{unavailable || !rows ? pending : next ? clockLabel(next.starts) : "None scheduled"}</dd></div>
          {current.id === "banquet" && has("enquiries") && <div><dt>Open enquiries</dt><dd>{unavailable ? pending : enquiries ?? pending}</dd></div>}
        </dl>}
        <button className="primary" onClick={() => go(current.id)}>Open {current.short}<span aria-hidden="true"> ↗</span></button>
      </div>
    </section>
  );
}
