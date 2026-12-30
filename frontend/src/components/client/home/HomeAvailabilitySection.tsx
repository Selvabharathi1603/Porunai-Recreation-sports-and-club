import Link from "next/link";
import { ManagedImage } from "@/components/shared/ManagedMedia";
import { DEFAULT_HOME_AVAILABILITY, type HomeAvailabilityCmsData } from "@/types/homeCms";
import styles from "./HomeAvailabilitySection.module.css";

export default function HomeAvailabilitySection({
  data,
  motionEnabled,
}: {
  data?: HomeAvailabilityCmsData;
  motionEnabled: boolean;
}) {
  const { heading, description, actionLabel, imageUrl } = { ...DEFAULT_HOME_AVAILABILITY, ...data };

  return (
    <section className={styles.section} aria-labelledby="home-availability-title" data-motion={motionEnabled}>
      <Link href="/tv?source=availability" className={styles.shortcut} prefetch={false}>
        <div className={styles.copy}>
          <h2 id="home-availability-title">{heading}</h2>
          <p>{description}</p>
        </div>
        <div className={styles.art} aria-hidden="true">
          <ManagedImage src={imageUrl} alt="" />
          <span className={styles.lanes} />
        </div>
        <span className={styles.action}>{actionLabel} <span aria-hidden="true">→</span></span>
      </Link>
    </section>
  );
}
