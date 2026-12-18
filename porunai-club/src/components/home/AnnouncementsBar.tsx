"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Sparkles, X } from "lucide-react";

export default function AnnouncementsBar() {
  const [open, setOpen] = useState(true);

  if (!open) return null;

  return (
    <div className="bg-[#17362a] border-b border-[#F5C724]/25 px-4 py-2 text-xs text-[#F4F6F5]">
      <div className="mx-auto max-w-7xl flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center justify-center gap-2 mx-auto text-center">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C724] px-2.5 py-0.5 text-[11px] font-bold text-[#122B21]">
            <Sparkles className="h-3 w-3" />
            100% Direct Venue Booking
          </span>
          <span className="text-[#b5c7bf]">
            Save ₹500+ in third-party aggregator convenience fees
          </span>
          <Link
            href="/membership"
            className="font-semibold text-[#F5C724] underline underline-offset-4 hover:text-[#ffd644]"
          >
            Explore All-Access Passes
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Dismiss announcement"
          className="text-[#b5c7bf] hover:text-[#F5C724] p-1 rounded-md cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
