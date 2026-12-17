import Link from "next/link";
import { DollarSign, Briefcase, Star, Clock, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FREELANCER_ORDERS } from "@/data/mock";

export const dynamic = "force-dynamic";

const MONTHLY_BARS = [
  { month: "Jul", val: 45 },
  { month: "Aug", val: 62 },
  { month: "Sep", val: 58 },
  { month: "Oct", val: 78 },
  { month: "Nov", val: 85 },
  { month: "Dec", val: 96 },
];

export default function FreelancerDashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="wc-container py-12 w-full flex-1 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#262626]">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
              Creator Studio
            </p>
            <h1 className="font-display uppercase text-5xl sm:text-6xl leading-[0.9] text-white">
              Good afternoon, Aarav
            </h1>
            <p className="text-sm text-[#999999]">
              Here&apos;s how your studio is performing this month.
            </p>
          </div>
          <Link href="/freelancers/aarav-mehta" className="wc-btn-primary self-start">
            View Public Profile
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Earnings",
              value: "$4,820",
              sub: "+18% vs last month",
              icon: <DollarSign className="w-5 h-5 text-[#30f1c7]" />,
            },
            {
              label: "Active Orders",
              value: "3",
              sub: "2 due this week",
              icon: <Briefcase className="w-5 h-5 text-[#a974ff]" />,
            },
            {
              label: "Average Rating",
              value: "4.9",
              sub: "214 verified reviews",
              icon: <Star className="w-5 h-5 text-amber-400" />,
            },
            {
              label: "Response Time",
              value: "30m",
              sub: "Top 5% in category",
              icon: <Clock className="w-5 h-5 text-[#30c2f2]" />,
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

        <div className="lg:col-span-5 bg-[#0f0f0f] p-6 sm:p-8 rounded-2xl border border-[#262626] flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Monthly Earnings</h2>
              <p className="text-xs text-[#808080] mt-0.5">Last 6 months</p>
            </div>
            <div className="h-[260px] flex-1 flex flex-col items-center gap-2.5 relative">
              {MONTHLY_BARS.map((b) => (
                <div
                  key={b.month}
                  className="flex-1 flex flex-col items-center gap-1.5 relative"
                >
                  <div className="h-full w-full rounded-t-md bg-[#a974ff] hover:bg-[#30f1c7] transition-colors absolute bottom-0 left-0 right-0">
                    <div
                      className="absolute top-0 left-0 right-0 bottom-0 bg-[#1a1a1a]"
                      style={{ height: `${b.val}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-[#808080] flex w-full justify-center">{b.month}</span>
                </div>
              ))}
              <div className="absolute top-0 left-0 right-0 text-xs font-medium text-[#808080]">
                Last 6 months
              </div>
            </div>

          <div className="lg:col-span-7 bg-[#0f0f0f] p-6 sm:p-8 rounded-2xl border border-[#262626]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white">Active Orders</h2>
              <Link
                href="/messages"
                className="text-xs font-semibold text-[#a974ff] hover:text-white transition"
              >
                Open Messages →
              </Link>
            </div>
            <div className="divide-y divide-[#262626]">
              {FREELANCER_ORDERS.map((order) => (
                <div
                  key={order.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{order.title}</p>
                    <p className="text-xs text-[#808080] mt-0.5">
                      {order.counterparty} • Due {order.due}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                        order.status === "Completed"
                          ? "bg-[#30f1c7]/10 text-[#30f1c7] border-[#30f1c7]/25"
                          : "bg-[#1b1340] text-[#a974ff] border-[#a974ff]/30"
                      }`}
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
        </div>
      </main>

      <Footer />
    </div>
  );
}
