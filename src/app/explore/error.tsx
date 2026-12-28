"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function ExploreError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-5 py-20">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#0e0e0f] p-8 text-center space-y-4">
        <div className="mx-auto w-11 h-11 rounded-full bg-[#ff5975]/10 border border-[#ff5975]/25 flex items-center justify-center text-[#ff5975]">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-semibold text-white">Couldn&apos;t load services</h1>
          <p className="text-sm text-[#8a8a8a]">
            Something went wrong while fetching marketplace listings. Please try again.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="wc-btn-primary px-5 py-2.5 text-sm cursor-pointer"
          >
            Try again
          </button>
          <Link href="/" className="wc-btn-outlined px-5 py-2.5 text-sm">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
