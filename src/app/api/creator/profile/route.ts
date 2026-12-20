import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/api-auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCreatorProfile } from "@/lib/creator-data";
import { readBoolean, readCategory, readStringList, readText } from "@/lib/creator-validation";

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

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const fullName = readText(body.full_name, 80);
  if (!fullName) return NextResponse.json({ error: "Full name is required." }, { status: 400 });

  const payload = {
    id: guard.profile.id,
    full_name: fullName,
    headline: readText(body.headline, 120),
    bio: readText(body.bio, 2000),
    location: readText(body.location, 100),
    avatar_url: readText(body.avatar_url, 1000),
    skills: readStringList(body.skills),
    equipment: readStringList(body.equipment),
    category: readCategory(body.category),
    is_available: readBoolean(body.is_available, true),
  };

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("creator_profiles")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ profile: data }, { status: 200 });
}
