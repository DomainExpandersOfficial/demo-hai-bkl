import Link from "next/link";
import { CreditCard, FolderKanban, Heart, CheckCircle2, Plus } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CLIENT_ORDERS } from "@/data/mock";

export const dynamic = "force-dynamic";

export default function ClientDashboardPage() {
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
              Welcome back, Kiran
            </h1>
            <p className="text-sm text-[#999999]">
              Manage your active shoots, reel edits, and creators.
            </p>
          </div>
          <Link href="/explore" className="wc-btn-primary self-start">
            <Plus className="w-4 h-4" />
            Post a Job / Hire
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Spent",
              value: "$550",
              sub: "Across 3 projects",
              icon: <CreditCard className="w-5 h-5 text-[#30f1c7]" />,
            },
            {
              label: "Active Projects",
              value: "2",
              sub: "1 in review",
              icon: <FolderKanban className="w-5 h-5 text-[#a974ff]" />,
            },
            {
              label: "Saved Creators",
              value: "6",
              sub: "Top rated pros",
              icon: <Heart className="w-5 h-5 text-[#ff5975]" />,
            },
            {
              label: "Completed",
              value: "12",
              sub: "100% on-time",
              icon: <CheckCircle2 className="w-5 h-5 text-[#30c2f2]" />,
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-[#0f0f0f] p-6 rounded-2xl border border-[#262626]"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-medium text-[#999999]">{kpi.label}</span>
                {kpi.icon}
              </div>
              <p className="text-3xl font-black text-white">{kpi.value}</p>
              <p className="text-xs text-[#8c8c8c] mt-1">{kpi.sub}</p>
            </div>
          ))}
        </div>

        <div className="bg-[#0f0f0f] p-6 sm:p-8 rounded-2xl border border-[#262626]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-white">Your Projects</h2>
            <Link
              href="/messages"
              className="text-xs font-semibold text-[#a974ff] hover:text-white transition"
            >
              Message Creator →
            </Link>
          </div>
          <div className="divide-y divide-[#262626]">
            {CLIENT_ORDERS.map((order) => (
              <div
                key={order.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{order.title}</p>
                  <p className="text-xs text-[#808080] mt-0.5">
                    {order.id} • Creator: {order.counterparty} • Due {order.due}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                      order.status === "Completed"
                        ? "bg-[#30f1c7]/10 text-[#30f1c7] border-[#30f1c7]/25"
                        : "bg-[#1b1340] text-[#a974ff] border-[#a974ff]/30"
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black`}
                  >
                    {order.status}
                  </span>
                  <span className="text-sm font-bold text-white min-w-[52px] text-right">
                    {order.amount}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
