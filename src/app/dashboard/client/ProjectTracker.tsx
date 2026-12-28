"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, MessageSquare, Star, X } from "lucide-react";
import type { BookingLeadRecord } from "@/types/creator";
import { CLIENT_TRANSITIONS } from "@/lib/creator-validation";
import { detectCountryFromBrowser, formatMoneyFromUsd } from "@/lib/format";
import { initialsForName } from "@/lib/media";

const STEPS = ["pending", "accepted", "in_progress", "completed"] as const;
const STEP_LABEL: Record<string, string> = {
  pending: "Requested",
  accepted: "Accepted",
  in_progress: "In progress",
  completed: "Completed",
};

const STATUS_STYLE: Record<string, string> = {
  pending: "text-[#a974ff] border-[#a974ff]/30 bg-[#a974ff]/10",
  accepted: "text-[#30c2f2] border-[#30c2f2]/30 bg-[#30c2f2]/10",
  rejected: "text-[#ff9db0] border-[#ff5975]/30 bg-[#ff5975]/10",
  in_progress: "text-[#ffd166] border-[#ffd166]/30 bg-[#ffd166]/10",
  completed: "text-[#30f1c7] border-[#30f1c7]/30 bg-[#30f1c7]/10",
  cancelled: "text-[#999999] border-[#333333] bg-[#1a1a1a]",
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

async function parseResponse(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

export function ProjectTracker({ bookings }: { bookings: BookingLeadRecord[] }) {
  const router = useRouter();
  const [items, setItems] = useState(bookings);
  const [busyId, setBusyId] = useState("");
  const [reviewFor, setReviewFor] = useState<BookingLeadRecord | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [countryCode, setCountryCode] = useState("US");

  useEffect(() => {
    setCountryCode(detectCountryFromBrowser());
  }, []);

  async function cancel(booking: BookingLeadRecord) {
    if (!window.confirm(`Cancel your request "${booking.subject}"?`)) return;
    setBusyId(booking.id);
    setMessage("");
    try {
      const result = await parseResponse(
        await fetch("/api/leads", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: booking.id, status: "cancelled" }),
        })
      );
      setMessage("Booking cancelled.");
      setItems((current) =>
        current.map((item) =>
          item.id === booking.id
            ? { ...item, status: "cancelled", cancelled_at: result?.lead?.cancelled_at ?? new Date().toISOString() }
            : item
        )
      );
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not cancel booking.");
    } finally {
      setBusyId("");
    }
  }

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reviewFor) return;
    setBusyId(reviewFor.id);
    setMessage("");
    try {
      await parseResponse(
        await fetch("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            booking_id: reviewFor.id,
            rating,
            comment,
          }),
        })
      );
      setMessage("Thank you. Your review is published.");
      setItems((current) =>
        current.map((item) => (item.id === reviewFor.id ? { ...item, hasReview: true } : item))
      );
      setReviewFor(null);
      setComment("");
      setRating(5);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit review.");
    } finally {
      setBusyId("");
    }
  }

  const currentStep = (status: string) => STEPS.indexOf(status as (typeof STEPS)[number]);

  return (
    <div className="space-y-4">
      {message && (
        <p className="text-xs text-[#a974ff] border border-[#a974ff]/30 bg-[#a974ff]/10 rounded-lg px-3 py-2">
          {message}
        </p>
      )}

      {items.length === 0 && (
        <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-12 text-center space-y-2">
          <p className="text-base font-bold text-white">No projects yet</p>
          <p className="text-xs text-[#999999]">
            Book a service to start tracking a real project with a creator.
          </p>
        </div>
      )}

      {items.map((booking) => {
        const step = currentStep(booking.status);
        const terminal = booking.status === "rejected" || booking.status === "cancelled";
        const canCancel = Boolean(CLIENT_TRANSITIONS[booking.status]?.includes("cancelled"));
        const canReview = booking.status === "completed" && !booking.hasReview;
        const budgetNum = Number(booking.budget);
        const hasBudget = booking.budget !== null && booking.budget !== undefined && Number.isFinite(budgetNum);

        return (
          <article key={booking.id} className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-5 sm:p-7">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-[#1b1340] border border-[#a974ff]/30 text-[#a974ff] flex items-center justify-center text-[10px] font-black shrink-0">
                    {initialsForName(booking.creator?.full_name)}
                  </span>
                  <h3 className="text-base font-bold text-white">{booking.subject || "Untitled project"}</h3>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${STATUS_STYLE[booking.status] ?? STATUS_STYLE.pending}`}
                  >
                    {(booking.status ?? "pending").replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs text-[#999999]">
                  Creator: {booking.creator?.full_name ?? "WellCraft Creator"}
                  {booking.service?.title ? ` · ${booking.service.title}` : ""}
                </p>
                <p className="text-xs text-[#808080] flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" />
                  Requested {formatDate(booking.created_at)} · Deadline {formatDate(booking.deadline)}
                  {hasBudget && ` · Budget ${formatMoneyFromUsd(budgetNum, { countryCode })}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/messages?booking=${booking.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-[#30c2f2]/30 text-[#30c2f2] hover:bg-[#30c2f2]/10 transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Message
                </Link>
                {canReview && (
                  <button
                    type="button"
                    onClick={() => {
                      setReviewFor(booking);
                      setMessage("");
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-[#30f1c7]/30 text-[#30f1c7] hover:bg-[#30f1c7]/10 transition"
                  >
                    <Star className="w-3.5 h-3.5" /> Leave review
                  </button>
                )}
                {booking.hasReview && (
                  <span className="text-[11px] font-semibold text-[#30f1c7] flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Reviewed
                  </span>
                )}
                {canCancel && (
                  <button
                    type="button"
                    disabled={busyId === booking.id}
                    onClick={() => void cancel(booking)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-[#ff5975]/30 text-[#ff9db0] hover:bg-[#ff5975]/10 transition disabled:opacity-60"
                  >
                    <X className="w-3.5 h-3.5" /> Cancel request
                  </button>
                )}
              </div>
            </div>

            <p className="text-sm text-[#b3b3b3] leading-relaxed whitespace-pre-wrap mt-4 border-t border-[#262626] pt-4">
              {booking.message}
            </p>

            {terminal ? (
              <p className="text-xs text-[#808080] mt-4">
                {booking.status === "cancelled"
                  ? `Cancelled on ${formatDate(booking.cancelled_at)}`
                  : "This request was not accepted."}
              </p>
            ) : (
              <div className="mt-5 flex items-center gap-1.5">
                {STEPS.map((item, index) => (
                  <div key={item} className="flex-1 flex items-center gap-1.5">
                    <div
                      className={`h-1.5 flex-1 rounded-full ${
                        step >= index ? "bg-[#a974ff]" : "bg-[#262626]"
                      }`}
                    />
                    <span
                      className={`hidden sm:block text-[10px] whitespace-nowrap ${
                        step >= index ? "text-[#b3b3b3]" : "text-[#666666]"
                      }`}
                    >
                      {STEP_LABEL[item]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        );
      })}

      {reviewFor && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={submitReview}
            className="w-full max-w-lg bg-[#0f0f0f] rounded-2xl border border-[#333333] p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
                  Project review
                </p>
                <h2 className="text-lg font-bold text-white mt-1">{reviewFor.subject}</h2>
              </div>
              <button
                type="button"
                onClick={() => setReviewFor(null)}
                aria-label="Close review form"
                className="text-[#999999] hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#b3b3b3]">Your rating</p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    aria-label={`${value} star${value > 1 ? "s" : ""}`}
                    className="transition hover:scale-110"
                  >
                    <Star
                      className={`w-7 h-7 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-[#444444]"}`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-2">
              <span className="text-xs font-semibold text-[#b3b3b3]">Comment (optional)</span>
              <textarea
                rows={4}
                maxLength={2000}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className="w-full rounded-xl border border-[#333333] bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-[#a974ff]"
                placeholder="What went well? What could be better?"
              />
            </label>

            <button
              type="submit"
              disabled={busyId === reviewFor.id}
              className="wc-btn-primary w-full py-3.5 disabled:opacity-60"
            >
              <MessageSquare className="w-4 h-4" />
              Publish review
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
