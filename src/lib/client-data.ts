import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import type { BookingLeadRecord, BookingReviewRecord } from "@/types/creator";
import { isPreviewMode, previewBookings, previewReviews } from "@/lib/preview-data";
import { initialsForName } from "@/lib/media";

function usePublicDemoData() {
  return isPreviewMode() || !isServerSupabaseConfigured();
}

function safeNumber(value: unknown, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

async function clientOrNull() {
  if (!isServerSupabaseConfigured()) return null;
  return createServerSupabaseClient();
}

/** Full lifecycle data for one client, scoped by client_id in the query itself. */
export async function getClientBookings(clientId: string): Promise<BookingLeadRecord[]> {
  if (isPreviewMode()) return previewBookings.filter((b) => b.client_id === clientId);
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("booking_leads")
    .select("*")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  if (error) return [];
  const bookings = (data ?? []) as unknown as BookingLeadRecord[];
  if (bookings.length === 0) return bookings;

  const creatorIds = [...new Set(bookings.map((booking) => booking.creator_id).filter(Boolean))];
  const serviceIds = [
    ...new Set(bookings.map((booking) => booking.service_id).filter(Boolean)),
  ] as string[];
  const bookingIds = [...new Set(bookings.map((booking) => booking.id).filter(Boolean))];

  const [{ data: creators }, { data: services }, { data: reviews }] = await Promise.all([
    creatorIds.length
      ? supabase
          .from("creator_profiles")
          .select("id, full_name, avatar_url, headline")
          .in("id", creatorIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string; avatar_url: string; headline: string }[] | null }),
    serviceIds.length
      ? supabase.from("creator_services").select("id, title, price").in("id", serviceIds)
      : Promise.resolve({ data: [] as { id: string; title: string; price: number }[] | null }),
    bookingIds.length
      ? supabase.from("project_reviews").select("booking_id").in("booking_id", bookingIds)
      : Promise.resolve({ data: [] as { booking_id: string }[] | null }),
  ]);

  const creatorMap = new Map(
    ((creators ?? []) as { id: string; full_name: string; avatar_url: string; headline: string }[]).map(
      (item) => [item.id, item]
    )
  );
  const serviceMap = new Map(
    ((services ?? []) as { id: string; title: string; price: number }[]).map((item) => [item.id, item])
  );
  const reviewed = new Set(
    ((reviews ?? []) as { booking_id: string }[]).map((item) => item.booking_id)
  );

  return bookings.map((booking) => ({
    ...booking,
    creator: creatorMap.get(booking.creator_id),
    service: booking.service_id ? serviceMap.get(booking.service_id) : undefined,
    hasReview: reviewed.has(booking.id),
  }));
}

export async function getClientBookingById(id: string, clientId: string): Promise<BookingLeadRecord | null> {
  const bookings = await getClientBookings(clientId);
  return bookings.find((booking) => booking.id === id) ?? null;
}

export async function getClientStats(clientId: string) {
  const bookings = await getClientBookings(clientId);
  const activeStatuses = ["accepted", "in_progress"];
  const committedStatuses = ["accepted", "in_progress", "completed"];

  return {
    total: bookings.length,
    pending: bookings.filter((booking) => booking.status === "pending").length,
    active: bookings.filter((booking) => activeStatuses.includes(booking.status)).length,
    completed: bookings.filter((booking) => booking.status === "completed").length,
    // Committed budget is not a payment figure: no provider is integrated.
    committedBudget: bookings
      .filter((booking) => committedStatuses.includes(booking.status))
      .reduce((sum, booking) => sum + safeNumber(booking.budget), 0),
  };
}

async function attachClientNames(
  supabase: NonNullable<Awaited<ReturnType<typeof clientOrNull>>>,
  reviews: BookingReviewRecord[]
): Promise<BookingReviewRecord[]> {
  if (reviews.length === 0) return reviews;

  const clientIds = [...new Set(reviews.map((review) => review.client_id).filter(Boolean))];
  if (clientIds.length === 0) {
    return reviews.map((review) => ({ ...review, client_name: "WellCraft Client" }));
  }
  const { data: clients } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", clientIds);

  const clientMap = new Map(
    ((clients ?? []) as { id: string; full_name: string }[]).map((item) => [item.id, item])
  );

  return reviews.map((review) => ({
    ...review,
    client_name: clientMap.get(review.client_id)?.full_name || "WellCraft Client",
  }));
}

export async function getCreatorReviews(creatorId: string): Promise<BookingReviewRecord[]> {
  if (usePublicDemoData()) return previewReviews.filter((r) => r.creator_id === creatorId);
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("project_reviews")
    .select("*")
    .eq("creator_id", creatorId)
    .order("created_at", { ascending: false })
    .limit(40);

  if (error) return [];
  return attachClientNames(supabase, (data ?? []) as unknown as BookingReviewRecord[]);
}

/** Public homepage feed. Only real completed-project reviews exist in this table. */
export async function getRecentReviews(limit = 8): Promise<BookingReviewRecord[]> {
  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.trunc(limit), 1), 20) : 8;
  if (usePublicDemoData()) return previewReviews.slice(0, safeLimit);
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("project_reviews")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(safeLimit);

  if (error) return [];
  return attachClientNames(supabase, (data ?? []) as unknown as BookingReviewRecord[]);
}

/** Real rating derived only from verified completed-project reviews. */
export async function getCreatorRating(creatorId: string) {
  if (usePublicDemoData()) {
    const rows = previewReviews.filter((r) => r.creator_id === creatorId);
    const valid = rows.map((r) => Number(r.rating)).filter((n) => Number.isFinite(n));
    if (valid.length === 0) return { rating: 0, reviewCount: 0 };
    const avg = valid.reduce((sum, n) => sum + n, 0) / valid.length;
    return { rating: Math.round(avg * 10) / 10, reviewCount: valid.length };
  }
  const supabase = await clientOrNull();
  if (!supabase) return { rating: 0, reviewCount: 0 };

  const { data, error } = await supabase
    .from("project_reviews")
    .select("rating")
    .eq("creator_id", creatorId);

  if (error || !data || data.length === 0) return { rating: 0, reviewCount: 0 };
  const valid = (data as { rating: number | null }[])
    .map((row) => Number(row.rating))
    .filter((n) => Number.isFinite(n));
  if (valid.length === 0) return { rating: 0, reviewCount: 0 };
  const total = valid.reduce((sum, n) => sum + n, 0);
  return {
    rating: Math.round((total / valid.length) * 10) / 10,
    reviewCount: valid.length,
  };
}

export function initialsForClient(name?: string | null) {
  return initialsForName(name);
}
