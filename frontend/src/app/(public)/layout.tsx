import { Suspense } from "react";
import ClubFooter from "@/components/client/layout/ClubFooter";
import { TrayProvider } from "@/components/client/booking/TrayContext";
import TrayDrawer from "@/components/client/booking/TrayDrawer";
import { AuthProvider } from "@/components/client/auth/AuthContext";
import AuthModal from "@/components/client/auth/AuthModal";
import PublicLayoutShell from "@/components/client/layout/PublicLayoutShell";
import FacilityLaunchProvider from "@/components/client/facility-launch/FacilityLaunch";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <FacilityLaunchProvider><TrayProvider>
        <PublicLayoutShell>
          <Suspense fallback={<div className="min-h-[60vh]" />}>{children}</Suspense>
          <ClubFooter />
        </PublicLayoutShell>
        <TrayDrawer />
        <AuthModal />
      </TrayProvider></FacilityLaunchProvider>
    </AuthProvider>
  );
}
