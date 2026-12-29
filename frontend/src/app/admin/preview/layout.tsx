import type { Metadata } from "next";
import { AuthProvider } from "@/components/client/auth/AuthContext";
import { TrayProvider } from "@/components/client/booking/TrayContext";
import FacilityLaunchProvider from "@/components/client/facility-launch/FacilityLaunch";
export const metadata: Metadata = { title: "Private page preview", robots: { index: false, follow: false } };
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider><FacilityLaunchProvider><TrayProvider>{children}</TrayProvider></FacilityLaunchProvider></AuthProvider>;
}
