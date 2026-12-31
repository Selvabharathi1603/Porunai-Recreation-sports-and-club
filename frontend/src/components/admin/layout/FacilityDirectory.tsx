import Image from "next/image";
import { useRef } from "react";
import { useInView } from "framer-motion";
import type { TvStatusPayload } from "@/types/tv";
import { useData } from "./Kit";
import { places } from "./facilityArt";
import type { Go } from "./registry";
import styles from "./FacilityDirectory.module.css";

type Place = typeof places[number];

function scheduleDetail(id: Place["id"], feed?: TvStatusPayload, failed?: string) {
  if (!feed) return failed ? "Availability unavailable" : "Loading availability…";
  if (id === "turf") {
    if (feed.config?.services?.turf?.mode === "COMING_SOON") return "Coming soon";
    if (feed.turf?.closed) return "Closed today";
    const next = feed.turf?.slots.find(slot => !slot.isOngoing && slot.status === "BOOKED");
    return next ? "Next booking · " + next.label : "No upcoming booked slots today";
  }
  if (id === "pool") {
    if (feed.config?.services?.pool?.mode === "COMING_SOON") return "Coming soon";
    const next = feed.pool?.sessions.find(slot => !slot.isOngoing && slot.status !== "CLOSED");
    return next ? next.label + " · " + next.openSpots + (next.openSpots === 1 ? " spot left" : " spots left") : "No upcoming sessions today";
  }
  if (feed.config?.services?.coworking?.mode === "COMING_SOON") return "Coming soon";
  const space = feed.coworking?.spaces.find(space => space.openCount > 0);
  return space ? space.name + " · " + space.openCount + " available" : "No spaces available today";
}

function FacilityCard({ place, detail, go }: { place: Place; detail: string; go: Go }) {
  const ref = useRef<HTMLButtonElement>(null);
  const visible = useInView(ref, { once: true, amount: 0.15 });
  return (
    <button ref={ref} type="button" className={styles.card} data-place={place.id} data-visible={visible}
      onClick={() => go(place.id, place.id === "cafe" ? { view: "menu" } : undefined)}>
      <span className={styles.art} aria-hidden="true">
        <i className={styles.mark} />
        <Image unoptimized src={place.image} alt="" width={320} height={180} />
      </span>
      <span className={styles.copy}>
        <strong>{place.title}</strong>
        <span>{detail}</span>
      </span>
      <span className={styles.arrow} aria-hidden="true">↗</span>
    </button>
  );
}

export default function FacilityDirectory({ go, has }: { go: Go; has: (id: string) => boolean }) {
  const feed = useData<TvStatusPayload>("tv");
  const overview = useData<{ enquiries: number }>("admin/overview?days=1");
  const enquiries = overview.data?.enquiries;
  return (
    <section className={styles.directory} aria-label="Facility directory">
      {places.filter(place => has(place.id)).map(place => {
        let detail: string;
        if (place.id === "cafe") detail = "Manage menu";
        else if (place.id === "banquet") detail = enquiries === undefined
          ? (overview.error ? "Enquiry count unavailable" : "Loading enquiries…")
          : enquiries + (enquiries === 1 ? " open enquiry" : " open enquiries");
        else detail = scheduleDetail(place.id, feed.data, feed.error);
        return <FacilityCard key={place.id} place={place} detail={detail} go={go} />;
      })}
    </section>
  );
}
