import type { Metadata } from "next";
import TurfPageClient from "@/components/client/turf/TurfPageClient";

export const metadata: Metadata = {
  title: "Turf Arena — Football, Volleyball & Cricket | Porunai Club",
  description:
    "Explore FIFA-grade turf engineering, book Football, Volleyball, and Cricket slots, split court fees with zero convenience fee, and find open squad spots.",
};

export default function TurfPage() {
  return <TurfPageClient />;
}
