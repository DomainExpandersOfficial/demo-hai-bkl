import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  getCreatorCompletedCounts,
  getPublicCreators,
  getPublicServices,
  getPublicShowcase,
  publicServicesToServiceItems,
} from "@/lib/creator-data";
import { getCreatorRatings } from "@/lib/client-data";
import { initialsForName } from "@/lib/media";
import type { Freelancer } from "@/types";
import { ExploreClient } from "./ExploreClient";

export const revalidate = 60;

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const initialView = params.view === "showcase" ? "showcase" : "services";

  const [serviceRecords, showcasePosts, profiles] = await Promise.all([
    getPublicServices(),
    getPublicShowcase(),
    getPublicCreators(),
  ]);

  const creatorIds = profiles.map((p) => p.id);
  const [services, ratings, completedCounts] = await Promise.all([
    publicServicesToServiceItems(serviceRecords),
    getCreatorRatings(creatorIds),
    getCreatorCompletedCounts(creatorIds),
  ]);

  const creators: Freelancer[] = profiles.map((profile) => {
    const rating = ratings.get(profile.id) ?? { rating: 0, reviewCount: 0 };
    const name = profile.full_name || "WellCraft Creator";
    return {
      id: profile.id,
      name,
      initials: initialsForName(name),
      role: profile.headline || profile.category || "WellCraft Creator",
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
    <div className="min-h-screen flex flex-col bg-black">
      <Navbar />
      <ExploreClient
        initialServices={services}
        initialShowcasePosts={showcasePosts}
        initialCreators={creators}
        initialView={initialView}
      />
      <Footer />
    </div>
  );
}
