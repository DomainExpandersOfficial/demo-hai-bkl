"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("WellCraft route error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-5 text-center">
      <div className="max-w-md w-full rounded-2xl border border-[#262626] bg-[#0b0b0b] p-8 space-y-5">
        <div className="mx-auto w-12 h-12 rounded-2xl border border-[#ff5975]/30 bg-[#ff5975]/10 flex items-center justify-center">
          <AlertCircle className="w-6 h-6 text-[#ff5975]" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display uppercase text-4xl leading-none text-white">
            Something went wrong
          </h1>
          <p className="text-sm text-[#9a9a9a] leading-relaxed">
            An unexpected error interrupted this page. Try again or return to the homepage.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
          <button type="button" onClick={reset} className="wc-btn-primary py-3 px-6">
            <RefreshCw className="w-4 h-4" />
            Try again
          </button>
          <Link href="/" className="wc-btn-outlined py-3 px-6">
            Go home
          </Link>
        </div>
        {error.digest && (
          <p className="text-[10px] text-[#555555] font-mono">Ref: {error.digest}</p>
        )}
      </div>
    </div>
  );
}
