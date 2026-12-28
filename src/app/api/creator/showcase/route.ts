import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiRole, requireApiSupabase } from "@/lib/api-auth";
import { getCreatorShowcase } from "@/lib/creator-data";
import { SHOWCASE_BUCKET } from "@/lib/storage";
import {
  isUuid,
  readBoolean,
  readCategory,
  readJsonObject,
  readRequiredText,
  readStringList,
  readText,
} from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function GET() {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  return NextResponse.json({ posts: await getCreatorShowcase(guard.profile.id) }, { status: 200 });
}

export async function POST(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return badRequest("Invalid JSON body.");

  const titleResult = readRequiredText(body.title, 160, "Title");
  if (titleResult.error) return badRequest(titleResult.error);

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const publish = readBoolean(body.is_published, false);
  const { data, error } = await db.supabase
    .from("showcase_posts")
    .insert({
      creator_id: guard.profile.id,
      title: titleResult.text!,
      description: readText(body.description, 4000),
      category: readCategory(body.category),
      tags: readStringList(body.tags, 12, 40),
      is_published: publish,
      published_at: publish ? new Date().toISOString() : null,
    })
    .select("*")
    .maybeSingle();

  if (error) return badRequest(error.message);
  revalidatePath("/", "layout");
  return NextResponse.json({ post: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return badRequest("Invalid JSON body.");

  const id = readText(body.id, 50);
  if (!isUuid(id)) return badRequest("Invalid showcase id.");

  const patch: Record<string, unknown> = {};
  if ("title" in body) {
    const result = readRequiredText(body.title, 160, "Title");
    if (result.error) return badRequest(result.error);
    patch.title = result.text;
  }
  if ("description" in body) patch.description = readText(body.description, 4000);
  if ("category" in body) patch.category = readCategory(body.category);
  if ("tags" in body) patch.tags = readStringList(body.tags, 12, 40);
  if ("is_published" in body) {
    const publish = readBoolean(body.is_published, false);
    patch.is_published = publish;
    patch.published_at = publish ? new Date().toISOString() : null;
  }

  if (Object.keys(patch).length === 0) return badRequest("No valid fields to update.");

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const { data, error } = await db.supabase
    .from("showcase_posts")
    .update(patch)
    .eq("id", id)
    .eq("creator_id", guard.profile.id)
    .select("*")
    .maybeSingle();

  if (error) return badRequest(error.message);
  if (!data) return NextResponse.json({ error: "Showcase post not found." }, { status: 404 });

  revalidatePath("/", "layout");
  return NextResponse.json({ post: data }, { status: 200 });
}

export async function DELETE(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!isUuid(id)) return badRequest("Invalid showcase id.");

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const supabase = db.supabase;

  // Verify ownership first, then remove storage objects while the post (and its
  // RLS storage policy) still exists. Deleting the post first would orphan the files.
  const { data: post } = await supabase
    .from("showcase_posts")
    .select("id")
    .eq("id", id)
    .eq("creator_id", guard.profile.id)
    .maybeSingle();

  if (!post) return NextResponse.json({ error: "Showcase post not found." }, { status: 404 });

  const { data: media } = await supabase
    .from("showcase_media")
    .select("storage_path")
    .eq("showcase_id", id);

  const paths = (media ?? []).map((item) => item.storage_path).filter(Boolean);
  if (paths.length) {
    await supabase.storage.from(SHOWCASE_BUCKET).remove(paths);
  }

  const { error } = await supabase
    .from("showcase_posts")
    .delete()
    .eq("id", id)
    .eq("creator_id", guard.profile.id);

  if (error) return badRequest(error.message);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true }, { status: 200 });
}
