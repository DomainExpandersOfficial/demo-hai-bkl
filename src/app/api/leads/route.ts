import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole, requireApiSupabase } from "@/lib/api-auth";
import { getClientBookings, getClientBookingById } from "@/lib/client-data";
import { getCreatorLeads, getCreatorProfile } from "@/lib/creator-data";
import {
  CLIENT_TRANSITIONS,
  CREATOR_TRANSITIONS,
  isUuid,
  readBudget,
  readDeadline,
  readJsonObject,
  readLeadStatus,
  readRequiredText,
  readText,
  type BookingStatus,
} from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

function badRequest(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Creator sees inbound leads; client sees their own bookings. Never both. */
export async function GET() {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  const items =
    guard.profile.role === "creator"
      ? await getCreatorLeads(guard.profile.id)
      : guard.profile.role === "client"
        ? await getClientBookings(guard.profile.id)
        : [];

  return NextResponse.json({ leads: items, bookings: items }, { status: 200 });
}

export async function POST(request: Request) {
  const guard = await requireApiRole("client");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return badRequest("Invalid JSON body.");

  const creatorId = readText(body.creator_id, 50);
  const serviceId = readText(body.service_id, 50);
  if (!isUuid(creatorId)) return badRequest("Invalid creator.");
  if (creatorId === guard.profile.id) return badRequest("You cannot book your own service.");

  const subject = readRequiredText(body.subject, 160, "Project title");
  const description = readRequiredText(
    body.project_description ?? body.message,
    4000,
    "Project description"
  );
  if (subject.error) return badRequest(subject.error);
  if (description.error) return badRequest(description.error);

  const hasBudgetInput =
    body.budget !== null && body.budget !== undefined && (typeof body.budget !== "string" || Boolean(body.budget.trim()));
  const budget = readBudget(body.budget);
  if (budget === null && hasBudgetInput) return badRequest("Enter a valid budget.");

  const deadline = readDeadline(body.deadline);
  if (deadline === null && readText(body.deadline, 20)) {
    return badRequest("Enter a valid deadline in yyyy-mm-dd format.");
  }

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const supabase = db.supabase;
  const creator = await getCreatorProfile(creatorId);
  if (!creator) return badRequest("Creator not found.", 404);

  let validServiceId: string | null = null;
  if (serviceId) {
    if (!isUuid(serviceId)) return badRequest("Invalid service.");
    const { data: service } = await supabase
      .from("creator_services")
      .select("id")
      .eq("id", serviceId)
      .eq("creator_id", creatorId)
      .eq("is_active", true)
      .maybeSingle();
    if (!service) return badRequest("Service not found.", 404);
    validServiceId = service.id;
  }

  const { data, error } = await supabase
    .from("booking_leads")
    .insert({
      creator_id: creatorId,
      client_id: guard.profile.id,
      client_name: guard.profile.fullName,
      service_id: validServiceId,
      subject: subject.text!,
      message: description.text!,
      budget,
      deadline,
      status: "pending",
    })
    .select("*")
    .maybeSingle();

  if (error) return badRequest(error.message);
  return NextResponse.json({ lead: data }, { status: 201 });
}

/**
 * Both participants can act, but with different powers: the creator accepts,
 * rejects, starts and completes; the client may only cancel. Ownership and
 * transition rules are also enforced by RLS + the database trigger.
 */
export async function PATCH(request: Request) {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return badRequest("Invalid JSON body.");

  const id = readText(body.id, 50);
  const status = readLeadStatus(body.status);
  if (!isUuid(id)) return badRequest("Invalid booking id.");
  if (!status) return badRequest("Invalid booking status.");

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const supabase = db.supabase;

  const booking = guard.profile.role === "client"
    ? await getClientBookingById(id, guard.profile.id)
    : null;

  if (guard.profile.role === "client") {
    if (!booking) return badRequest("Booking not found.", 404);
    if (!CLIENT_TRANSITIONS[booking.status]?.includes(status)) {
      return badRequest("Clients may only cancel an active booking.", 403);
    }
  } else if (guard.profile.role === "creator") {
    const { data: own } = await supabase
      .from("booking_leads")
      .select("id, status")
      .eq("id", id)
      .eq("creator_id", guard.profile.id)
      .maybeSingle();
    if (!own) return badRequest("Booking not found.", 404);
    if (!CREATOR_TRANSITIONS[own.status as BookingStatus]?.includes(status)) {
      return badRequest("That status change is not allowed.", 400);
    }
  } else {
    return badRequest("Your account role cannot manage bookings.", 403);
  }

  const { data, error } = await supabase
    .from("booking_leads")
    .update({ status })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) return badRequest(error.message);
  if (!data) return badRequest("Booking not found.", 404);
  if (status === "completed") revalidatePath("/", "layout");
  return NextResponse.json({ lead: data }, { status: 200 });
}
