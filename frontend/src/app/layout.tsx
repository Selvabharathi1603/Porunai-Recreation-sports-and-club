import { ManagedMediaProvider } from "@/components/shared/ManagedMedia";
import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/shared/ToastContext";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://porunaisportsandrecreationclub.com").replace(/\/+$/, "");
const SHARE_IMAGE = new URL("/porunai-share.jpg?v=1", SITE_URL).href;

export const metadata: Metadata = {
  icons: {
    icon: [{ url: "/porunai-goat-tab.png?v=5", sizes: "64x64", type: "image/png" }],
  },
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Porunai Sports & Recreation Club | Tirunelveli",
    template: "%s | Porunai Sports & Recreation Club",
  },
  description:
    "FIFA-standard turf, swimming pool, co-working space, mini banquet, and refuel cafe in Tirunelveli.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Porunai Sports & Recreation Club",
    title: "Porunai Sports & Recreation Club | Tirunelveli",
    description:
      "FIFA-standard turf, swimming pool, co-working space, mini banquet, and refuel cafe in Tirunelveli.",
    images: [{ url: SHARE_IMAGE, width: 1200, height: 630, type: "image/jpeg", alt: "Porunai Sports & Recreation Club in Tirunelveli" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Porunai Sports & Recreation Club | Tirunelveli",
    description:
      "FIFA-standard turf, swimming pool, co-working space, mini banquet, and refuel cafe in Tirunelveli.",
    images: [{ url: SHARE_IMAGE, alt: "Porunai Sports & Recreation Club in Tirunelveli" }],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Noto+Sans+Tamil:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="bg-[#122B21] text-[#F4F6F5] antialiased">
        <ToastProvider><ManagedMediaProvider>
          <div className="min-h-screen w-full overflow-x-clip">{children}</div>
        </ManagedMediaProvider></ToastProvider>
      </body>
    </html>
  );
}
