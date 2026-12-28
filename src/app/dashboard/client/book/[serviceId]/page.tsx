import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { requireRole } from "@/lib/auth-server";
import { getCreatorProfile, getPublicServiceById } from "@/lib/creator-data";
import { isUuid } from "@/lib/creator-validation";
import { formatMoneyFromUsd } from "@/lib/format";
import { BookingForm } from "./BookingForm";

export const dynamic = "force-dynamic";

function Unavailable() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <main className="wc-container py-24 w-full flex-1 text-center space-y-3">
        <h1 className="font-display uppercase text-5xl text-white">Service unavailable</h1>
        <p className="text-sm text-[#999999]">
          This package is no longer active. Choose another service from Explore.
        </p>
        <Link href="/explore" className="wc-btn-primary inline-flex py-3 px-6 mt-3">
          Explore services
        </Link>
      </main>
      <Footer />
    </div>
  );
}

export default async function BookServicePage({
  params,
}: {
  params: Promise<{ serviceId: string }>;
}) {
  const user = await requireRole("client");
  const { serviceId } = await params;
  if (!isUuid(serviceId)) return <Unavailable />;

  const service = await getPublicServiceById(serviceId);
  if (!service) return <Unavailable />;

  const creator = await getCreatorProfile(service.creator_id);
  if (!creator) return <Unavailable />;
  const h = await headers();
  const countryCode = h.get("x-vercel-ip-country") || h.get("x-country-code") || "US";
  const listedPrice = formatMoneyFromUsd(Number.isFinite(Number(service.price)) ? Number(service.price) : 0, {
    countryCode,
  });

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="wc-container py-10 sm:py-14 w-full flex-1">
        <Link
          href={`/services/${service.id}`}
          className="inline-flex items-center gap-2 text-xs text-[#999999] hover:text-white transition mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to service
        </Link>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <BookingForm
              service={{
                id: service.id,
                title: service.title || "Untitled service",
                price: Number.isFinite(Number(service.price)) ? Number(service.price) : 0,
                deliveryDays: service.delivery_days || 1,
              }}
              creator={{ id: creator.id, name: creator.full_name }}
              clientName={user.fullName}
            />
          </div>

          <aside className="lg:col-span-4">
            <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-6 space-y-4 lg:sticky lg:top-28">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
                Booking summary
              </p>
              <div className="aspect-video rounded-xl overflow-hidden border border-[#262626] bg-[#080808]">
                {service.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={service.image_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[#666666]">
                    No preview image
                  </div>
                )}
              </div>
              <h2 className="text-lg font-bold text-white leading-snug">{service.title}</h2>
              <p className="text-xs text-[#999999]">{creator.full_name}</p>
              <div className="flex items-center justify-between border-t border-[#262626] pt-4 text-sm">
                <span className="text-[#999999]">Listed price</span>
                <span className="font-bold text-white">{listedPrice}</span>
              </div>
              <p className="text-[11px] text-[#666666] leading-relaxed">
                Your budget is a booking preference, not a payment. No card is charged and no
                escrow is created.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
