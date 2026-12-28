import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { requireApiRole, requireApiSupabase } from "@/lib/api-auth";
import { getCreatorReviews, getRecentReviews } from "@/lib/client-data";
import { isUuid, readJsonObject, readRating, readText } from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

function badRequest(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Public, real reviews only — one per completed booking. */
export async function GET(request: NextRequest) {
  const creatorId = request.nextUrl.searchParams.get("creator_id");

  if (creatorId !== null) {
    if (!isUuid(creatorId)) return badRequest("Invalid creator id.");
    return NextResponse.json({ reviews: await getCreatorReviews(creatorId) }, { status: 200 });
  }

  // No creator filter: public homepage feed of verified completed-project reviews.
  return NextResponse.json({ reviews: await getRecentReviews() }, { status: 200 });
}

export async function POST(request: Request) {
  const guard = await requireApiRole("client");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return badRequest("Invalid JSON body.");

  const bookingId = readText(body.booking_id, 50);
  const rating = readRating(body.rating);
  if (!isUuid(bookingId)) return badRequest("Invalid booking id.");
  if (rating === null) return badRequest("Choose a rating between 1 and 5.");

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const supabase = db.supabase;

  // Ownership and completion are checked here and again by RLS on insert.
  const { data: booking } = await supabase
    .from("booking_leads")
    .select("id, creator_id, client_id, status")
    .eq("id", bookingId)
    .eq("client_id", guard.profile.id)
    .maybeSingle();

  if (!booking) return badRequest("Booking not found.", 404);
  if (booking.status !== "completed") {
    return badRequest("Reviews are available after a project is completed.", 403);
  }

    const { data, error } = await supabase
      .from("project_reviews")
      .insert({
        booking_id: bookingId,
        creator_id: booking.creator_id,
        client_id: guard.profile.id,
        rating,
        comment: readText(body.comment, 2000),
        reviewer_name: guard.profile.fullName || "WellCraft Client",
      })
      .select("*")
      .maybeSingle();

  if (error) {
    if (error.code === "23505") return badRequest("You already reviewed this booking.", 409);
    // Fallback if migration 006 hasn't added reviewer_name yet.
    if (error.message?.includes("reviewer_name")) {
      const retry = await supabase
        .from("project_reviews")
        .insert({
          booking_id: bookingId,
          creator_id: booking.creator_id,
          client_id: guard.profile.id,
          rating,
          comment: readText(body.comment, 2000),
        })
        .select("*")
        .maybeSingle();
      if (retry.error) {
        if (retry.error.code === "23505") return badRequest("You already reviewed this booking.", 409);
        return badRequest(retry.error.message);
      }
      revalidatePath("/", "layout");
      return NextResponse.json({ review: retry.data }, { status: 201 });
    }
    return badRequest(error.message);
  }

  revalidatePath("/", "layout");
  return NextResponse.json({ review: data }, { status: 201 });
}
