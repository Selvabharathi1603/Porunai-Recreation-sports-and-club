"use client";

import Link from "next/link";
import styles from "./HomeAvailabilitySection.module.css";

export default function HomeAvailabilitySection({ motionEnabled }: { motionEnabled: boolean }) {
  return <section className={styles.section} aria-labelledby="home-availability-title" data-motion={motionEnabled}>
    <div className={styles.feature}>
      <div className={styles.copy}>
        <h2 id="home-availability-title">Find your time to play.</h2>
        <p className={styles.description}>See today’s turf and swimming pool slots, check what’s booked, and choose a time that works for you.</p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/tv?source=availability">Check Availability</Link>
          <Link className={styles.secondary} href="/book-now">Book Now</Link>
        </div>
      </div>
      <div className={styles.photos} aria-hidden="true">
        <div className={styles.turf}><span>Sports Turf</span></div>
        <div className={styles.pool}><span>Swimming Pool</span></div>
      </div>
    </div>
  </section>;
}
