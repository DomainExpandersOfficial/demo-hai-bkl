import Link from "next/link";
import { CalendarClock, CheckCircle2, FolderKanban, Plus, Wallet } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { requireRole } from "@/lib/auth-server";
import { getClientBookings, getClientStats } from "@/lib/client-data";
import { ProjectTracker } from "./ProjectTracker";
import { formatMoneyFromUsd } from "@/lib/format";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function ClientDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("client");
  const [stats, bookings] = await Promise.all([
    getClientStats(user.id),
    getClientBookings(user.id),
  ]);
  const params = await searchParams;
  const h = await headers();
  const countryCode = h.get("x-vercel-ip-country") || h.get("x-country-code") || "US";

  const cards = [
    {
      label: "Pending requests",
      value: String(stats.pending),
      sub: "Awaiting creator response",
      icon: <CalendarClock className="w-5 h-5 text-[#a974ff]" />,
    },
    {
      label: "Active projects",
      value: String(stats.active),
      sub: `${stats.total} total bookings`,
      icon: <FolderKanban className="w-5 h-5 text-[#30c2f2]" />,
    },
    {
      label: "Completed",
      value: String(stats.completed),
      sub: "Ready for your review",
      icon: <CheckCircle2 className="w-5 h-5 text-[#30f1c7]" />,
    },
    {
      label: "Committed budget",
      value: formatMoneyFromUsd(stats.committedBudget, { countryCode }),
      sub: "Booking value estimate (not charged)",
      icon: <Wallet className="w-5 h-5 text-[#ffd166]" />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="wc-container py-12 w-full flex-1 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#262626]">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
              Client Workspace
            </p>
            <h1 className="font-display uppercase text-5xl sm:text-6xl leading-[0.9] text-white">
              Welcome, {(user.fullName || "there").trim().split(/\s+/)[0] || "there"}
            </h1>
            <p className="text-sm text-[#999999]">
              Track real bookings with verified creators. Your account and database records are the
              source of truth.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 self-start">
            <Link href="/explore" className="wc-btn-primary">
              <Plus className="w-4 h-4" />
              Find a creator
            </Link>
            <Link href="/messages" className="wc-btn-outlined">
              Messages
            </Link>
          </div>
        </div>

        {params.booked === "1" && (
          <p className="text-xs text-[#30f1c7] border border-[#30f1c7]/30 bg-[#30f1c7]/10 rounded-lg px-3 py-2">
            Booking request sent. It now appears in the creator&apos;s leads dashboard.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="bg-[#0f0f0f] p-5 sm:p-6 rounded-2xl border border-[#262626]"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="text-xs font-medium text-[#999999]">{card.label}</span>
                {card.icon}
              </div>
              <p className="text-3xl font-black text-white">{card.value}</p>
              <p className="text-xs text-[#8c8c8c] mt-1">{card.sub}</p>
            </div>
          ))}
        </div>

        <div className="bg-[#0f0f0f] p-6 sm:p-8 rounded-2xl border border-[#262626]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-lg font-bold text-white">Your Projects</h2>
              <p className="text-xs text-[#808080] mt-0.5">
                Status changes are made by the creator. You can cancel an active request or review a
                completed project.
              </p>
            </div>
            <Link
              href="/explore?view=showcase"
              className="text-xs font-semibold text-[#a974ff] hover:text-white transition"
            >
              Browse showcase
            </Link>
          </div>

          <ProjectTracker bookings={bookings} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
