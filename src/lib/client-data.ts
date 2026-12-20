import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import type { BookingLeadRecord, BookingReviewRecord } from "@/types/creator";
import { isPreviewMode, previewBookings, previewReviews } from "@/lib/preview-data";

async function clientOrNull() {
  if (!isServerSupabaseConfigured()) return null;
  return createServerSupabaseClient();
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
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

  const creatorIds = [...new Set(bookings.map((booking) => booking.creator_id))];
  const serviceIds = [
    ...new Set(bookings.map((booking) => booking.service_id).filter(Boolean)),
  ] as string[];
  const bookingIds = bookings.map((booking) => booking.id);

  const [{ data: creators }, { data: services }, { data: reviews }] = await Promise.all([
    supabase
      .from("creator_profiles")
      .select("id, full_name, avatar_url, headline")
      .in("id", creatorIds),
    serviceIds.length
      ? supabase.from("creator_services").select("id, title, price").in("id", serviceIds)
      : Promise.resolve({ data: [] as { id: string; title: string; price: number }[] | null }),
    supabase.from("project_reviews").select("booking_id").in("booking_id", bookingIds),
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
  if (isPreviewMode()) {
    const rows = previewBookings.filter((b) => b.client_id === clientId);
    return {
      total: rows.length,
      pending: rows.filter((b) => b.status === "pending").length,
      active: rows.filter((b) => b.status === "accepted" || b.status === "in_progress").length,
      completed: rows.filter((b) => b.status === "completed").length,
      reviewed: rows.filter((b) => b.hasReview).length,
      activeBookings: rows.filter((b) => b.status === "accepted" || b.status === "in_progress").length,
      completedBookings: rows.filter((b) => b.status === "completed").length,
      committedBudget: rows.filter((b) => ["accepted","in_progress","completed"].includes(b.status)).reduce((sum,b)=>sum + (b.budget ?? 0), 0),
      totalSpend: rows.filter((b) => ["accepted","in_progress","completed"].includes(b.status)).reduce((s,b)=>s + (b.budget ?? 0), 0),
    };
  }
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
      .reduce((sum, booking) => sum + Number(booking.budget ?? 0), 0),
  };
}

async function attachClientNames(
  supabase: NonNullable<Awaited<ReturnType<typeof clientOrNull>>>,
  reviews: BookingReviewRecord[]
): Promise<BookingReviewRecord[]> {
  if (reviews.length === 0) return reviews;

  const clientIds = [...new Set(reviews.map((review) => review.client_id))];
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
  if (isPreviewMode()) return previewReviews.filter((r) => r.creator_id === creatorId);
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
  if (isPreviewMode()) return previewReviews.slice(0, limit);
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 20);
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
  if (isPreviewMode()) {
    const rows = previewReviews.filter((r) => r.creator_id === creatorId);
    if (rows.length === 0) return { rating: 0, reviewCount: 0 };
    const avg = rows.reduce((sum, r) => sum + r.rating, 0) / rows.length;
    return { rating: Math.round(avg * 10) / 10, reviewCount: rows.length };
  }
  const supabase = await clientOrNull();
  if (!supabase) return { rating: 0, reviewCount: 0 };

  const { data, error } = await supabase
    .from("project_reviews")
    .select("rating")
    .eq("creator_id", creatorId);

  if (error || !data || data.length === 0) return { rating: 0, reviewCount: 0 };
  const rows = data as { rating: number }[];
  const total = rows.reduce((sum, row) => sum + Number(row.rating), 0);
  return {
    rating: Math.round((total / rows.length) * 10) / 10,
    reviewCount: rows.length,
  };
}

export function initialsForClient(name: string) {
  return initials(name);
}
