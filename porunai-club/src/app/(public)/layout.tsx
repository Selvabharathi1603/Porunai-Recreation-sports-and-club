import { Suspense } from "react";
import ClubFooter from "@/components/home/ClubFooter";
import { TrayProvider } from "@/components/booking/TrayContext";
import TrayDrawer from "@/components/booking/TrayDrawer";
import { AuthProvider } from "@/components/auth/AuthContext";
import AuthModal from "@/components/auth/AuthModal";
import PublicLayoutShell from "@/components/home/PublicLayoutShell";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <TrayProvider>
        <PublicLayoutShell>
          <Suspense fallback={<div className="min-h-[60vh]" />}>{children}</Suspense>
          <ClubFooter />
        </PublicLayoutShell>
        <TrayDrawer />
        <AuthModal />
      </TrayProvider>
    </AuthProvider>
  );
}
