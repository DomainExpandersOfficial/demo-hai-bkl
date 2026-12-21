import { NextResponse, type NextRequest } from "next/server";
import { getCreatorCompletedCounts, getPublicCreators } from "@/lib/creator-data";
import { getCreatorRatings } from "@/lib/client-data";
import { initialsForName } from "@/lib/media";
import { readCategory } from "@/lib/creator-validation";
import type { Freelancer } from "@/types";

export const dynamic = "force-dynamic";

/** Public creator discovery. All fields come from real database profiles. */
export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const category = readCategory(request.nextUrl.searchParams.get("category") ?? "");
  const profiles = await getPublicCreators();

  const filtered = profiles.filter((profile) => {
    const matchCategory = !category || profile.category === category;
    const skills = Array.isArray(profile.skills) ? profile.skills : [];
    const haystack = [
      profile.full_name,
      profile.headline,
      profile.bio,
      profile.location,
      ...skills,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return matchCategory && (!query || haystack.includes(query));
  });

  const creatorIds = filtered.map((p) => p.id);
  const [completedCounts, ratings] = await Promise.all([
    getCreatorCompletedCounts(creatorIds),
    getCreatorRatings(creatorIds),
  ]);

  const freelancers: Freelancer[] = filtered.map((profile) => {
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

  return NextResponse.json({ freelancers }, { status: 200 });
}
