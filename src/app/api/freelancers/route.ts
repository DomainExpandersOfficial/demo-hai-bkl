import { NextResponse, type NextRequest } from "next/server";
import { getPublicCreators } from "@/lib/creator-data";
import { getCreatorRating } from "@/lib/client-data";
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
    const haystack = [
      profile.full_name,
      profile.headline,
      profile.bio,
      profile.location,
      ...(profile.skills ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return matchCategory && (!query || haystack.includes(query));
  });

  const freelancers: Freelancer[] = await Promise.all(
    filtered.map(async (profile) => {
      const rating = await getCreatorRating(profile.id);
      return {
        id: profile.id,
        name: profile.full_name,
        initials: initialsForName(profile.full_name),
        role: profile.headline || profile.category || "WellCraft Creator",
        location: profile.location || "Location not set",
        rating: rating.rating,
        reviewCount: rating.reviewCount,
        completedOrders: 0,
        responseTime: "—",
        hourlyRate: 0,
        bio: profile.bio || "This creator is setting up their studio profile.",
        skills: profile.skills ?? [],
        equipment: profile.equipment ?? [],
        demos: [],
        avatarUrl: profile.avatar_url || "",
      };
    })
  );

  return NextResponse.json({ freelancers }, { status: 200 });
}
