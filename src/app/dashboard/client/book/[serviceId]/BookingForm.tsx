"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { USD_TO_INR, detectCountryFromBrowser, formatMoneyFromUsd } from "@/lib/format";

const FIELD =
  "w-full rounded-xl border border-[#333333] bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-[#a974ff] placeholder:text-[#666666]";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function BookingForm({
  service,
  creator,
  clientName,
}: {
  service: { id: string; title: string; price: number; deliveryDays: number };
  creator: { id: string; name: string };
  clientName: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [countryCode, setCountryCode] = useState("US");
  useEffect(() => { setCountryCode(detectCountryFromBrowser()); }, []);
  const currency = countryCode === "IN" ? "INR" : "USD";
  const budgetLabel = formatMoneyFromUsd(service.price, { countryCode });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    const form = new FormData(event.currentTarget);
    const rawBudget = String(form.get("budget") ?? "").trim();
    const parsedBudget = rawBudget ? Number(rawBudget) : null;
    // booking_leads.budget is stored in base USD across all dashboards and APIs.
    const budgetUsd =
      parsedBudget !== null && Number.isFinite(parsedBudget)
        ? currency === "INR"
          ? Math.round((parsedBudget / USD_TO_INR) * 100) / 100
          : parsedBudget
        : rawBudget;

    const payload = {
      creator_id: creator.id,
      service_id: service.id,
      subject: form.get("subject"),
      project_description: form.get("project_description"),
      budget: budgetUsd,
      deadline: form.get("deadline"),
    };

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not send booking request.");

      setMessage("Booking request sent. Redirecting to your bookings...");
      router.push("/dashboard/client?booked=1");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not send booking request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-6 sm:p-9 space-y-6"
    >
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
          Booking request
        </p>
        <h1 className="font-display uppercase text-4xl sm:text-5xl leading-none text-white">
          Tell us about the project
        </h1>
        <p className="text-sm text-[#999999]">
          Booking as {clientName} for {creator.name}.
        </p>
      </div>

      <label className="block space-y-2">
        <span className="text-xs font-semibold text-[#b3b3b3]">Project title</span>
        <input
          name="subject"
          required
          maxLength={160}
          defaultValue={service.title}
          className={FIELD}
          placeholder="Launch reel for our new collection"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-xs font-semibold text-[#b3b3b3]">Project description</span>
        <textarea
          name="project_description"
          required
          rows={6}
          maxLength={4000}
          className={FIELD}
          placeholder="Deliverables, reference links, brand tone, number of revisions..."
        />
      </label>

      <div className="grid sm:grid-cols-2 gap-4">
        <label className="space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Your budget ({currency})</span>
          <input
            key={currency}
            name="budget"
            type="number"
            min="0"
            step="0.01"
            defaultValue={countryCode === "IN" ? Math.round((Number.isFinite(service.price) ? service.price : 0) * USD_TO_INR) : (Number.isFinite(service.price) ? service.price : 0)}
            className={FIELD}
          />
          <p className="text-[11px] text-[#808080]">Service base: {budgetLabel} (auto-converted by location).</p>
        </label>
        <label className="space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Preferred deadline</span>
          <input
            name="deadline"
            type="date"
            min={todayISO()}
            className={FIELD}
          />
        </label>
      </div>

      <p className="text-[11px] text-[#666666] leading-relaxed border-t border-[#262626] pt-5">
        This creates a real booking record linked to your account. It is <strong>not</strong> a
        payment. Payment gateway/escrow will be connected later (location-based currency & payout setup required before charging).
      </p>

      {message && (
        <p role="status" className="text-xs text-[#30f1c7] border border-[#30f1c7]/30 bg-[#30f1c7]/10 rounded-lg px-3 py-2">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-[#ff9db0] border border-[#ff5975]/30 bg-[#ff5975]/10 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="wc-btn-primary w-full py-3.5 disabled:opacity-60">
        <Send className="w-4 h-4" />
        {busy ? "Sending..." : "Send booking request"}
      </button>
    </form>
  );
}
