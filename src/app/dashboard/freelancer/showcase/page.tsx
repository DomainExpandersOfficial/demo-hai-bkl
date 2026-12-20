import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CreatorWorkspaceNav } from "@/components/creator/CreatorWorkspaceNav";
import { requireRole } from "@/lib/auth-server";
import { getCreatorShowcase } from "@/lib/creator-data";
import { ShowcaseManager } from "./ShowcaseManager";

export const dynamic = "force-dynamic";

export default async function CreatorShowcasePage() {
  const user = await requireRole("creator");
  const posts = await getCreatorShowcase(user.id);

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <CreatorWorkspaceNav />
      <main className="wc-container py-10 sm:py-14 w-full flex-1 space-y-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
            Portfolio
          </p>
          <h1 className="font-display uppercase text-4xl sm:text-5xl leading-[0.95] text-white">
            Showcase
          </h1>
          <p className="text-sm text-[#999999]">
            Only published posts appear in the public feed. You can edit or remove your own work anytime.
          </p>
        </div>
        <ShowcaseManager initialPosts={posts} />
      </main>
      <Footer />
    </div>
  );
}
