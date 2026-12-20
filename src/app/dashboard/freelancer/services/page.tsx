import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CreatorWorkspaceNav } from "@/components/creator/CreatorWorkspaceNav";
import { requireRole } from "@/lib/auth-server";
import { getCreatorServices } from "@/lib/creator-data";
import { ServiceManager } from "./ServiceManager";

export const dynamic = "force-dynamic";

export default async function CreatorServicesPage() {
  const user = await requireRole("creator");
  const services = await getCreatorServices(user.id);

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <CreatorWorkspaceNav />
      <main className="wc-container py-10 sm:py-14 w-full flex-1 space-y-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
            Service Catalogue
          </p>
          <h1 className="font-display uppercase text-4xl sm:text-5xl leading-[0.95] text-white">
            Your packages
          </h1>
          <p className="text-sm text-[#999999]">
            Every service is stored against your authenticated creator account.
          </p>
        </div>
        <ServiceManager initialServices={services} />
      </main>
      <Footer />
    </div>
  );
}
