import Link from "next/link";
import { Clock, CheckCircle2, MessageSquare, Star } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BookNowButton } from "@/components/booking/BookNowButton";
import { getPublicServiceById, publicServiceToServiceItem } from "@/lib/creator-data";
import { getCreatorReviews } from "@/lib/client-data";
import { initialsForName, toWebPUrl } from "@/lib/media";
import { formatMoneyFromUsd } from "@/lib/format";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

function Unavailable() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <main className="wc-container py-24 w-full flex-1 text-center space-y-3">
        <h1 className="font-display uppercase text-5xl text-white">Service unavailable</h1>
        <p className="text-sm text-[#999999]">
          This service is not published. Browse active packages in Explore.
        </p>
        <Link href="/explore" className="wc-btn-primary inline-flex py-3 px-6 mt-3">
          Explore services
        </Link>
      </main>
      <Footer />
    </div>
  );
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicServiceById(id);
  if (!record) return <Unavailable />;

  const [service, reviews] = await Promise.all([
    publicServiceToServiceItem(record),
    getCreatorReviews(record.creator_id),
  ]);
  const h = await headers();
  const countryCode = h.get("x-vercel-ip-country") || h.get("x-country-code") || "US";
  const priceLabel = formatMoneyFromUsd(service.price, { countryCode });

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
                  {service.freelancerAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={toWebPUrl(service.freelancerAvatarUrl)}
                      alt={service.freelancerName}
                      className="w-9 h-9 rounded-full object-cover ring-1 ring-white/15 shrink-0 bg-[#1a1a1d]"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center shrink-0">
                      {initialsForName(service.freelancerName)}
                    </span>
                  )}
                  <span className="font-semibold text-white group-hover:text-[#a974ff] transition">
                    {service.freelancerName}
                  </span>
                </Link>
                <span className="text-xs font-semibold px-3 py-1 rounded-full border border-[#333333] text-[#b3b3b3]">
                  {service.freelancerBadge || "Creator"}
                </span>
              </div>
            </div>

            <div className="wc-dark-stage h-72 sm:h-[420px] rounded-2xl relative overflow-hidden p-8 flex flex-col justify-between text-white border border-[#262626] bg-[#0f0f0f]">
              {service.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={toWebPUrl(service.image)}
                  alt={service.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30" />
              <span className="relative z-10 self-start text-xs font-medium bg-black/70 backdrop-blur-md border border-white/15 px-3.5 py-1.5 rounded-full">
                Deliverable Preview (WebP / WebM)
              </span>
              <div className="relative z-10">
                <p className="font-display uppercase text-4xl sm:text-5xl leading-none">
                  {service.category}
                </p>
                <p className="text-sm text-[#b3b3b3] mt-2">
                  Published by a verified WellCraft creator.
                </p>
              </div>
            </div>

            <section className="bg-[#0f0f0f] p-6 sm:p-8 rounded-2xl border border-[#262626] space-y-5">
              <h2 className="text-xl font-bold text-white">About this service</h2>
              {service.description ? (
                <p className="text-sm sm:text-base text-[#b3b3b3] leading-relaxed">
                  {service.description}
                </p>
              ) : (
                <p className="text-sm text-[#808080]">No description added yet.</p>
              )}

              {Array.isArray(service.includes) && service.includes.length > 0 && (
                <>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-[#808080] pt-4 border-t border-[#262626]">
                    What&apos;s included
                  </h3>
                  <ul className="grid sm:grid-cols-2 gap-3.5">
                    {service.includes.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-[#e5e5e5]">
                        <CheckCircle2 className="w-4 h-4 text-[#30f1c7] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-28">
            <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-7 space-y-6">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#a974ff]">
                  Standard Package
                </span>
                <span className="text-3xl font-black text-white">{priceLabel}</span>
              </div>
              <div className="flex items-center gap-5 text-xs font-medium text-[#b3b3b3] py-4 border-y border-[#262626]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#808080]" />
                  {service.deliveryDays} days delivery
                </span>
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#30f1c7]" />
                  Request first
                </span>
              </div>
              <div className="space-y-3">
                <BookNowButton serviceId={service.id} />
                <p className="text-[11px] text-[#666666] text-center">
                  Booking request only. No payment or escrow is integrated.
                </p>
                <Link
                  href={`/messages?start_creator=${service.freelancerId}`}
                  className="wc-btn-outlined w-full py-3.5"
                >
                  <MessageSquare className="w-4 h-4" />
                  Message creator
                </Link>
              </div>
            </div>
          </aside>
        </div>

        <section className="mt-12 pt-10 border-t border-[#262626] space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
              Verified feedback
            </p>
            <h2 className="text-xl font-bold text-white mt-1">
              Client reviews
              {(service.reviewCount ?? 0) > 0
                ? ` · ${(Number.isFinite(Number(service.rating)) ? Number(service.rating) : 0).toFixed(1)} (${service.reviewCount})`
                : ""}
            </h2>
          </div>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#808080] bg-[#0f0f0f] border border-[#262626] rounded-2xl p-8 text-center">
              No completed-project reviews yet.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {reviews.slice(0, 6).map((review) => {
                const stars = Math.min(5, Math.max(0, Math.round(Number(review.rating) || 0)));
                const dateObj = review.created_at ? new Date(review.created_at) : null;
                const dateText = dateObj && !Number.isNaN(dateObj.getTime()) ? dateObj.toLocaleDateString("en-IN") : "";
                return (
                <article key={review.id} className="bg-[#0f0f0f] border border-[#262626] rounded-2xl p-5 space-y-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: stars }).map((_, index) => (
                      <Star key={index} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-[#e5e5e5] leading-relaxed">
                    {review.comment || "No written comment."}
                  </p>
                  <p className="text-xs text-[#808080]">
                    {review.client_name || "WellCraft Client"}{dateText ? ` · ${dateText}` : ""}
                  </p>
                </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
