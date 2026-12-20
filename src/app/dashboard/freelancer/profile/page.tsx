import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CreatorWorkspaceNav } from "@/components/creator/CreatorWorkspaceNav";
import { requireRole } from "@/lib/auth-server";
import { getCreatorProfile } from "@/lib/creator-data";
import { ProfileForm } from "./ProfileForm";

export const dynamic = "force-dynamic";

export default async function CreatorProfilePage() {
  const user = await requireRole("creator");
  const profile = await getCreatorProfile(user.id);

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <CreatorWorkspaceNav />
      <main className="wc-container py-10 sm:py-14 w-full flex-1 space-y-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
            Creator Profile
          </p>
          <h1 className="font-display uppercase text-4xl sm:text-5xl leading-[0.95] text-white">
            Your studio identity
          </h1>
          <p className="text-sm text-[#999999]">
            {user.email} · Role: creator (stored in your database profile)
          </p>
        </div>
        <ProfileForm profile={profile} />
      </main>
      <Footer />
    </div>
  );
}
