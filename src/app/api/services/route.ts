import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiRole, requireApiSupabase } from "@/lib/api-auth";
import {
  getPublicServices,
  publicServicesToServiceItems,
} from "@/lib/creator-data";
import {
  isUuid,
  readBoolean,
  readCategory,
  readJsonObject,
  readPositiveInt,
  readPrice,
  readRequiredText,
  readSafeUrl,
  readStringList,
  readText,
} from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

// Public discovery data only — active services created by real creator accounts.
export async function GET() {
  const services = await getPublicServices();
  return NextResponse.json({ services: await publicServicesToServiceItems(services) }, { status: 200 });
}

export async function POST(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });

  const titleResult = readRequiredText(body.title, 160, "Title");
  if (titleResult.error) return NextResponse.json({ error: titleResult.error }, { status: 400 });

  const price = readPrice(body.price);
  const deliveryDays = readPositiveInt(body.delivery_days);
  if (price === null) return NextResponse.json({ error: "Enter a valid price." }, { status: 400 });
  if (deliveryDays === null) {
    return NextResponse.json({ error: "Enter a valid delivery time." }, { status: 400 });
  }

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
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePath("/", "layout");
  return NextResponse.json({ id: data?.id ?? null }, { status: 201 });
}

export async function DELETE(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid service id." }, { status: 400 });

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const { error } = await db.supabase
    .from("creator_services")
    .delete()
    .eq("id", id)
    .eq("creator_id", guard.profile.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true }, { status: 200 });
}
