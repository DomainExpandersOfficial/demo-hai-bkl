import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiRole, requireApiSupabase } from "@/lib/api-auth";
import { getCreatorProfile } from "@/lib/creator-data";
import { readBoolean, readCategory, readJsonObject, readSafeUrl, readStringList, readText } from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const profile = await getCreatorProfile(guard.profile.id);
  return NextResponse.json({ profile }, { status: 200 });
}

export async function PUT(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });

  const fullName = readText(body.full_name, 80);
  if (!fullName) return NextResponse.json({ error: "Full name is required." }, { status: 400 });

  const payload = {
    id: guard.profile.id,
    full_name: fullName,
    headline: readText(body.headline, 120),
    bio: readText(body.bio, 2000),
    location: readText(body.location, 100),
    avatar_url: readSafeUrl(body.avatar_url, 1000),
    skills: readStringList(body.skills),
    equipment: readStringList(body.equipment),
    category: readCategory(body.category),
    is_available: readBoolean(body.is_available, true),
  };

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const { data, error } = await db.supabase
    .from("creator_profiles")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  revalidatePath("/", "layout");
  return NextResponse.json({ profile: data }, { status: 200 });
}
