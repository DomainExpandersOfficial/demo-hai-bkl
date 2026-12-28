"use client";

import { createBrowserSupabaseClient, isBrowserSupabaseConfigured } from "@/lib/supabase/client";
import {
  ALLOWED_IMAGE_MIME,
  ALLOWED_VIDEO_MIME,
  MAX_AVATAR_BYTES,
  MAX_SHOWCASE_BYTES,
} from "@/lib/media";
import { AVATAR_BUCKET, SHOWCASE_BUCKET, avatarPath, showcasePath } from "@/lib/storage";

/**
 * Uploads validated WebP/WebM files directly to Supabase Storage using the
 * user's RLS session, avoiding Serverless Function body size caps (4.5 MB).
 */
export async function uploadCreatorMedia(options: {
  file: File;
  purpose: "avatar" | "showcase";
  showcaseId?: string;
}): Promise<{ bucket: string; path: string; public_url: string; media_type: "image" | "video" }> {
  if (!isBrowserSupabaseConfigured()) {
    throw new Error("Supabase Storage is not configured.");
  }

  const { file, purpose, showcaseId } = options;
  const isWebP = file.type === ALLOWED_IMAGE_MIME;
  const isWebM = file.type === ALLOWED_VIDEO_MIME;

  if (purpose === "avatar" && !isWebP) {
    throw new Error("Profile image must be WebP format.");
  }
  if (!isWebP && !isWebM) {
    throw new Error("Only WebP images and WebM videos are accepted.");
  }

  const maxBytes = purpose === "avatar" ? MAX_AVATAR_BYTES : MAX_SHOWCASE_BYTES;
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`File exceeds the ${mb} MB limit.`);
  }

  const supabase = createBrowserSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error("Your session expired. Please sign in again.");
  }

  const extension = isWebP ? "webp" : "webm";
  let bucket = AVATAR_BUCKET;
  let path = avatarPath(user.id, extension);

  if (purpose === "showcase") {
    if (!showcaseId) throw new Error("Choose a showcase post first.");
    bucket = SHOWCASE_BUCKET;
    path = showcasePath(user.id, showcaseId, `${crypto.randomUUID()}.${extension}`);
  }

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: isWebP ? ALLOWED_IMAGE_MIME : ALLOWED_VIDEO_MIME,
    upsert: purpose === "avatar",
  });

  if (error) throw new Error(error.message);

  const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path);
  if (!publicData?.publicUrl) {
    throw new Error("Could not resolve uploaded file URL.");
  }

  return {
    bucket,
    path,
    public_url: purpose === "avatar" ? `${publicData.publicUrl}?t=${Date.now()}` : publicData.publicUrl,
    media_type: isWebP ? "image" : "video",
  };
}
