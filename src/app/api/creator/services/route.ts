import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiRole, requireApiSupabase } from "@/lib/api-auth";
import { getCreatorServices } from "@/lib/creator-data";
import {
  readBoolean,
  readCategory,
  readJsonObject,
  readPositiveInt,
  readPrice,
  readRequiredText,
  readSafeUrl,
  readStringList,
  readText,
  isUuid,
} from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function GET() {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  return NextResponse.json({ services: await getCreatorServices(guard.profile.id) }, { status: 200 });
}

export async function POST(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return badRequest("Invalid JSON body.");

  const titleResult = readRequiredText(body.title, 160, "Title");
  if (titleResult.error) return badRequest(titleResult.error);

  const price = readPrice(body.price);
  if (price === null) return badRequest("Enter a valid price.");

  const deliveryDays = readPositiveInt(body.delivery_days);
  if (deliveryDays === null) return badRequest("Enter a valid delivery time.");

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const { data, error } = await db.supabase
    .from("creator_services")
    .insert({
      creator_id: guard.profile.id,
      title: titleResult.text!,
      description: readText(body.description, 2000),
      category: readCategory(body.category),
      price,
      delivery_days: deliveryDays,
      is_active: readBoolean(body.is_active, true),
      image_url: readSafeUrl(body.image_url, 1000),
      includes: readStringList(body.includes, 20, 120),
    })
    .select("*")
    .maybeSingle();

  if (error) return badRequest(error.message);
  revalidatePath("/", "layout");
  return NextResponse.json({ service: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return badRequest("Invalid JSON body.");

  const id = readText(body.id, 50);
  if (!isUuid(id)) return badRequest("Invalid service id.");

  const patch: Record<string, unknown> = {};
  if ("title" in body) {
    const result = readRequiredText(body.title, 160, "Title");
    if (result.error) return badRequest(result.error);
    patch.title = result.text;
  }
  if ("description" in body) patch.description = readText(body.description, 2000);
  if ("category" in body) patch.category = readCategory(body.category);
  if ("price" in body) {
    const price = readPrice(body.price);
    if (price === null) return badRequest("Enter a valid price.");
    patch.price = price;
  }
  if ("delivery_days" in body) {
    const days = readPositiveInt(body.delivery_days);
    if (days === null) return badRequest("Enter a valid delivery time.");
    patch.delivery_days = days;
  }
  if ("is_active" in body) patch.is_active = readBoolean(body.is_active, true);
  if ("image_url" in body) patch.image_url = readSafeUrl(body.image_url, 1000);
  if ("includes" in body) patch.includes = readStringList(body.includes, 20, 120);

  if (Object.keys(patch).length === 0) return badRequest("No valid fields to update.");

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const { data, error } = await db.supabase
    .from("creator_services")
    .update(patch)
    .eq("id", id)
    .eq("creator_id", guard.profile.id)
    .select("*")
    .maybeSingle();

  if (error) return badRequest(error.message);
  if (!data) return NextResponse.json({ error: "Service not found." }, { status: 404 });

  revalidatePath("/", "layout");
  return NextResponse.json({ service: data }, { status: 200 });
}

export async function DELETE(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!isUuid(id)) return badRequest("Invalid service id.");

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const { data, error } = await db.supabase
    .from("creator_services")
    .delete()
    .eq("id", id)
    .eq("creator_id", guard.profile.id)
    .select("id")
    .maybeSingle();

  if (error) return badRequest(error.message);
  if (!data) return NextResponse.json({ error: "Service not found." }, { status: 404 });

  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true }, { status: 200 });
}
