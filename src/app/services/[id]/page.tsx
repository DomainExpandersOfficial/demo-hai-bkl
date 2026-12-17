import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, Clock, CheckCircle2, ShieldCheck, MessageSquare } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SERVICES } from "@/data/mock";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const service = SERVICES.find((s) => s.id === id) ?? SERVICES[0];
  if (!service) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="wc-container py-10 sm:py-14 w-full flex-1">
        <div className="text-xs text-[#808080] mb-6 flex items-center gap-2">
          <Link href="/explore" className="hover:text-white transition">
            Explore
          </Link>
          <span>/</span>
          <span className="text-[#b3b3b3]">{service.category}</span>
        </div>

        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-8">
            <div>
              <h1 className="text-3xl sm:text-5xl font-black text-white leading-[1.08] tracking-[-0.02em]">
                {service.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 mt-6 text-sm">
                <Link
                  href={`/freelancers/${service.freelancerId}`}
                  className="flex items-center gap-2.5 group"
                >
                  <span className="w-9 h-9 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center">
                    {service.freelancerAvatar}
                  </span>
                  <span className="font-semibold text-white group-hover:text-[#a974ff] transition">
                    {service.freelancerName}
                  </span>
                </Link>
                <span className="text-xs font-semibold px-3 py-1 rounded-full border border-[#333333] text-[#b3b3b3]">
                  {service.freelancerBadge}
                </span>
                <span className="flex items-center gap-1 font-semibold text-white">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {service.rating.toFixed(1)}
                  <span className="font-normal text-[#808080]">
                    ({service.reviewCount} reviews)
                  </span>
                </span>
              </div>
            </div>

            <div className="h-72 sm:h-[420px] rounded-2xl relative overflow-hidden p-8 flex flex-col justify-between text-white border border-[#262626] bg-[#0f0f0f]">
              <img
                src={service.image}
                alt={service.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30" />
              <span className="relative z-10 self-start text-xs font-medium bg-black/70 backdrop-blur-md border border-white/15 px-3.5 py-1.5 rounded-full">
                Deliverable Preview (WebP / WebM)
              </span>
              <div className="relative z-10">
                <p className="font-display uppercase text-4xl sm:text-5xl leading-none">
                  {service.category}
                </p>
                <p className="text-sm text-[#b3b3b3] mt-2">
                  Production-ready master files &amp; full commercial rights
                </p>
              </div>
            </div>

            <section className="bg-[#0f0f0f] p-6 sm:p-8 rounded-2xl border border-[#262626] space-y-5">
              <h2 className="text-xl font-bold text-white">About this service</h2>
              <p className="text-sm sm:text-base text-[#b3b3b3] leading-relaxed">
                {service.description}
              </p>

              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#808080] pt-4 border-t border-[#262626]">
                What&apos;s included
              </h3>
              <ul className="grid sm:grid-cols-2 gap-3.5">
                {service.includes.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[#e5e5e5]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#30f1c7] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-28">
            <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-7 space-y-6">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#a974ff]">
                  Standard Package
                </span>
                <span className="text-3xl font-black text-white">${service.price}</span>
              </div>
              <p className="text-sm text-[#999999] leading-relaxed">
                Complete end-to-end delivery with source files and 2 revision rounds.
              </p>
              <div className="flex items-center gap-5 text-xs font-medium text-[#b3b3b3] py-4 border-y border-[#262626]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#808080]" />
                  {service.deliveryDays} days delivery
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#30f1c7]" />
                  Escrow protected
                </span>
              </div>
              <div className="space-y-3">
                <Link href="/dashboard/client" className="wc-btn-primary w-full py-3.5">
                  Book Now (${service.price})
                </Link>
                <Link href="/messages" className="wc-btn-outlined w-full py-3.5">
                  <MessageSquare className="w-4 h-4" />
                  Message {service.freelancerName.split(" ")[0]}
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
