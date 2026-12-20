import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const founders = [
  {
    name: "WellCraft Team",
    role: "Founders",
    note: "Building a trusted marketplace where brands and creators can work with clarity, quality, and confidence.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <main className="wc-container pt-28 sm:pt-32 pb-20 flex-1">
        <div className="max-w-3xl space-y-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a974ff]">About WellCraft</p>
          <h1 className="font-display uppercase text-[clamp(2.4rem,6vw,5rem)] leading-[0.92] text-white">
            Meet the founders
          </h1>
          <p className="text-[#b3b3b3] text-base sm:text-lg leading-relaxed max-w-2xl">
            WellCraft is being built to make creative hiring simple and trustworthy. We focus on real portfolios,
            clear communication, and a smoother workflow between clients and creators.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {founders.map((f) => (
            <div key={f.name} className="rounded-2xl border border-[#262626] bg-[#0f0f0f] p-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-[#1b1340] border border-[#a974ff]/30 text-[#a974ff] flex items-center justify-center font-black">
                WC
              </div>
              <div>
                <p className="text-lg font-bold text-white">{f.name}</p>
                <p className="text-xs uppercase tracking-[0.14em] text-[#8a8a8a] mt-1">{f.role}</p>
              </div>
              <p className="text-sm text-[#b3b3b3] leading-relaxed">{f.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-12">
          <Link href="/explore" className="wc-btn-primary inline-flex">
            Explore creators
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
