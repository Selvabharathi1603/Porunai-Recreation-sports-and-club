"use client";

import React from "react";
import { useRouter } from "next/navigation";
import WhatsAppOtpAuth from "@/components/client/auth/WhatsAppOtpAuth";

export default function LoginPage() {
  const router = useRouter();

  return (
    <main className="min-h-svh bg-[#0c1e17] text-white flex flex-col items-center justify-center px-4 py-6 sm:py-12">
      <div className="mb-4 w-full max-w-[27rem]">
        <h1 className="font-sans text-xl font-semibold text-[#faf4de]">
          Porunai Sports Club
        </h1>
      </div>

      <WhatsAppOtpAuth
        ctaLabel="Continue to Club →"
        onVerified={(user, token) => {
          if (typeof window !== "undefined") {
            window.localStorage.setItem("porunai_user", JSON.stringify(user));
            window.localStorage.setItem("porunai_token", token);
          }
          router.push("/pool");
        }}
      />
    </main>
  );
}
