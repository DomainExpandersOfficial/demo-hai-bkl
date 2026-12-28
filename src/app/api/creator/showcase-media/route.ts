import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiRole, requireApiSupabase } from "@/lib/api-auth";
import { isUuid, readJsonObject, readSafeUrl, readText } from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const body = await readJsonObject(request);
  if (!body) return badRequest("Invalid JSON body.");

  const showcaseId = readText(body.showcase_id, 50);
  const mediaType = readText(body.media_type, 20);
  const storagePath = readText(body.storage_path, 500);
  const publicUrl = readSafeUrl(body.public_url, 1000);

  if (!isUuid(showcaseId)) return badRequest("Invalid showcase id.");
  if (mediaType !== "image" && mediaType !== "video") {
    return badRequest("Showcase accepts WebP images and WebM videos only.");
  }
  if (!storagePath || !publicUrl) return badRequest("Upload the media first.");
  const expectedExt = mediaType === "image" ? ".webp" : ".webm";
  if (
    !storagePath.toLowerCase().endsWith(expectedExt) ||
    !publicUrl.toLowerCase().includes(expectedExt)
  ) {
    return badRequest(
      mediaType === "image"
        ? "Showcase images must be in WebP format."
        : "Showcase videos must be in WebM format."
    );
  }

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const supabase = db.supabase;
  const { data: post } = await supabase
    .from("showcase_posts")
    .select("id")
    .eq("id", showcaseId)
    .eq("creator_id", guard.profile.id)
    .maybeSingle();

  if (!post) return NextResponse.json({ error: "Showcase post not found." }, { status: 404 });

  const sortOrder = typeof body.sort_order === "number" && Number.isFinite(body.sort_order) ? Math.trunc(body.sort_order) : 0;
  const { data, error } = await supabase
    .from("showcase_media")
    .insert({
      showcase_id: showcaseId,
      media_type: mediaType,
      storage_path: storagePath,
      public_url: publicUrl,
      sort_order: sortOrder,
    })
    .select("*")
    .maybeSingle();

  if (error) return badRequest(error.message);
  revalidatePath("/", "layout");
  return NextResponse.json({ media: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!isUuid(id)) return badRequest("Invalid media id.");

  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const supabase = db.supabase;
  const { data: media } = await supabase
    .from("showcase_media")
    .select("id, showcase_id, storage_path")
    .eq("id", id)
    .maybeSingle();

  if (!media) return NextResponse.json({ error: "Media not found." }, { status: 404 });

  const { data: post } = await supabase
    .from("showcase_posts")
    .select("id")
    .eq("id", media.showcase_id)
    .eq("creator_id", guard.profile.id)
    .maybeSingle();

  if (!post) return NextResponse.json({ error: "Media not found." }, { status: 404 });

  const { error } = await supabase.from("showcase_media").delete().eq("id", id);
  if (error) return badRequest(error.message);

  if (media.storage_path) {
    await supabase.storage.from("showcase-media").remove([media.storage_path]).catch(() => undefined);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true }, { status: 200 });
}
