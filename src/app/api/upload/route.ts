import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiRole, requireApiSupabase } from "@/lib/api-auth";
import {
  ALLOWED_IMAGE_MIME,
  ALLOWED_VIDEO_MIME,
  MAX_AVATAR_BYTES,
  MAX_SHOWCASE_BYTES,
  isRealWebMBytes,
  isRealWebPBytes,
} from "@/lib/media";
import { AVATAR_BUCKET, SHOWCASE_BUCKET, avatarPath, showcasePath } from "@/lib/storage";
import { isUuid, readText } from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const guard = await requireApiRole("creator");
  if (guard.error) return guard.error;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }
  const file = formData.get("file");
  const purpose = readText(formData.get("purpose"), 20);
  const showcaseId = readText(formData.get("showcase_id"), 50);

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No media file provided" }, { status: 400 });
  }

  const fileName = (file.name || "").toLowerCase();
  const isWebP = file.type === ALLOWED_IMAGE_MIME || fileName.endsWith(".webp");
  const isWebM = file.type === ALLOWED_VIDEO_MIME || fileName.endsWith(".webm");

  if (!isWebP && !isWebM) {
    return NextResponse.json(
      { error: "Only WebP images and WebM videos are accepted." },
      { status: 415 }
    );
  }

  const extension = isWebP ? "webp" : "webm";
  const mediaType = isWebP ? "image" : "video";
  const db = await requireApiSupabase();
  if (db.error) return db.error;
  const supabase = db.supabase;

  let bucket = AVATAR_BUCKET;
  let path = avatarPath(guard.profile.id, extension);

  if (purpose === "showcase") {
    if (!isUuid(showcaseId)) {
      return NextResponse.json({ error: "Choose a showcase post first." }, { status: 400 });
    }

    const { data: post } = await supabase
      .from("showcase_posts")
      .select("id")
      .eq("id", showcaseId)
      .eq("creator_id", guard.profile.id)
      .maybeSingle();

    if (!post) {
      return NextResponse.json({ error: "Showcase post not found." }, { status: 404 });
    }

    bucket = SHOWCASE_BUCKET;
    path = showcasePath(guard.profile.id, showcaseId, `${randomUUID()}.${extension}`);
  } else if (purpose !== "avatar") {
    return NextResponse.json({ error: "Invalid upload purpose." }, { status: 400 });
  }

  const maxBytes = purpose === "avatar" ? MAX_AVATAR_BYTES : MAX_SHOWCASE_BYTES;
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return NextResponse.json({ error: `File exceeds the ${mb} MB limit.` }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validMagic = isWebP ? isRealWebPBytes(bytes) : isRealWebMBytes(bytes);
  if (!validMagic) {
    return NextResponse.json(
      { error: `File contents do not match a valid ${extension.toUpperCase()} file.` },
      { status: 415 }
    );
  }
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, {
    contentType: isWebP ? ALLOWED_IMAGE_MIME : ALLOWED_VIDEO_MIME,
    upsert: purpose === "avatar",
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path);
  if (!publicData?.publicUrl) {
    return NextResponse.json({ error: "Could not resolve uploaded file URL." }, { status: 500 });
  }

  return NextResponse.json(
    {
      bucket,
      path,
      public_url: publicData.publicUrl,
      media_type: mediaType,
    },
    { status: 201 }
  );
}
