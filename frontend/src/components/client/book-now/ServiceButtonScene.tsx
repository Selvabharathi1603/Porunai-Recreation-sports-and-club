import type { BookNowServiceSlug } from "@/types/bookNow";
import styles from "./ServiceButtonScene.module.css";

export default function ServiceButtonScene({
  service,
  entering = false,
}: {
  service: BookNowServiceSlug | "cafe";
  entering?: boolean;
}) {
  const isGlide = service === "turf" || service === "pool";

  return (
    <span className={styles.scene} data-service={service} data-entering={entering} aria-hidden="true">
      {(service === "banquet" || service === "coworking") && <span className={styles.setting} />}
      {(isGlide || service === "cafe") && <span className={styles.subject} />}
    </span>
  );
}
