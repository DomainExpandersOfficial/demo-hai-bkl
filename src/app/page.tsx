import { preload } from "react-dom";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getPublicCreators, getCreatorCompletedCounts } from "@/lib/creator-data";
import { getCreatorRatings, getRecentReviews } from "@/lib/client-data";
import { initialsForName } from "@/lib/media";
import type { Freelancer } from "@/types";
import { HomeClient } from "./HomeClient";

export const revalidate = 60;

export default async function HomePage() {
  preload("/images/hero-bg.webp", {
    as: "image",
    type: "image/webp",
    fetchPriority: "high",
  });
  preload("/images/hero-bg-light.webp", {
    as: "image",
    type: "image/webp",
    fetchPriority: "high",
  });

  const [profiles, reviews] = await Promise.all([
    getPublicCreators(),
    getRecentReviews(8),
  ]);

  const creatorIds = profiles.map((p) => p.id);
  const [ratings, completedCounts] = await Promise.all([
    getCreatorRatings(creatorIds),
    getCreatorCompletedCounts(creatorIds),
  ]);

  const freelancers: Freelancer[] = profiles.map((profile) => {
    const rating = ratings.get(profile.id) ?? { rating: 0, reviewCount: 0 };
    const name = profile.full_name || "WellCraft Creator";
    return {
      id: profile.id,
      name,
      initials: initialsForName(name),
      role: profile.headline || profile.category || "WellCraft Creator",
      category: profile.category || "",
      location: profile.location || "Location not set",
      rating: rating.rating,
      reviewCount: rating.reviewCount,
      completedOrders: completedCounts.get(profile.id) ?? 0,
      responseTime: "—",
      hourlyRate: 0,
      bio: profile.bio || "This creator is setting up their studio profile.",
      skills: Array.isArray(profile.skills) ? profile.skills : [],
      equipment: Array.isArray(profile.equipment) ? profile.equipment : [],
      demos: [],
      avatarUrl: profile.avatar_url || "",
    };
  });

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <HomeClient
        freelancers={freelancers}
        reviews={reviews}
        navbar={<Navbar transparentOnTop />}
        footer={<Footer />}
      />
    </div>
  );
}
