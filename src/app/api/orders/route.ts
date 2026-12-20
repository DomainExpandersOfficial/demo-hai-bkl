import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { getClientBookings } from "@/lib/client-data";
import { getCreatorLeads } from "@/lib/creator-data";
import type { BookingLeadRecord } from "@/types/creator";

interface BookingOrder {
  id: string;
  title: string;
  counterparty: string;
  status: BookingLeadRecord["status"];
  due: string;
  amount: string;
}

export const dynamic = "force-dynamic";

/** Read-only projection of real bookings. No payment data is implied. */
function toOrder(booking: BookingLeadRecord, forClient: boolean): BookingOrder {
  const counterparty = forClient
    ? booking.creator?.full_name || "WellCraft Creator"
    : booking.client?.full_name || booking.client_name || "WellCraft Client";
  const budgetNum = Number(booking.budget);
  const hasBudget = booking.budget !== null && booking.budget !== undefined && Number.isFinite(budgetNum);

  return {
    id: booking.id,
    title: booking.subject || "Untitled project",
    counterparty,
    status: booking.status,
    due: booking.deadline || "—",
    amount: hasBudget ? `$${budgetNum.toFixed(2)}` : "—",
  };
}

export async function GET() {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  const forClient = guard.profile.role === "client";
  const bookings =
    guard.profile.role === "creator"
      ? await getCreatorLeads(guard.profile.id)
      : forClient
        ? await getClientBookings(guard.profile.id)
        : [];

  return NextResponse.json({ orders: bookings.map((booking) => toOrder(booking, forClient)) }, { status: 200 });
}

/** Booking creation lives in /api/leads so the lifecycle stays in one place. */
export async function POST() {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  return NextResponse.json(
    { error: "Booking requests are handled by POST /api/leads." },
    { status: 405 }
  );
}
