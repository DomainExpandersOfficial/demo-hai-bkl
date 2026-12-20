"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

export function bookingPathFor(serviceId: string) {
  return `/dashboard/client/book/${serviceId}`;
}

export function BookNowButton({
  serviceId,
  label = "Book Now",
  className = "wc-btn-primary w-full py-3.5",
}: {
  serviceId: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function startBooking() {
    setBusy(true);
    setMessage("");
    const bookingPath = bookingPathFor(serviceId);

    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) {
        router.push(`/auth?next=${encodeURIComponent(bookingPath)}`);
        return;
      }
      const data = (await response.json().catch(() => null)) as {
        user?: { role?: "client" | "creator" | null } | null;
      } | null;
      const role = data?.user?.role ?? null;

      if (!role) {
        // Guests come back to this exact booking form after a successful login.
        router.push(`/auth?next=${encodeURIComponent(bookingPath)}`);
        return;
      }
      if (role === "creator") {
        setMessage("Use a client account to book a service.");
        return;
      }
      router.push(bookingPath);
    } catch {
      setMessage("Could not check your session. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full space-y-2">
      <button type="button" onClick={() => void startBooking()} disabled={busy} className={className}>
        <span>{busy ? "Checking session..." : label}</span>
        <ArrowUpRight className="w-4 h-4" />
      </button>
      {message && <p className="text-xs text-[#ff9db0] text-center">{message}</p>}
    </div>
  );
}
