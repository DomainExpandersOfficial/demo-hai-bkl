import { NextResponse } from "next/server";

// Open upload endpoint enforcing WebP (images) and WebM (videos)
// TODO: Connect your object storage (S3 / Cloudflare R2 / Supabase Storage)
export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No media file provided" }, { status: 400 });
  }

  const isWebP = file.type === "image/webp" || file.name.endsWith(".webp");
  const isWebM = file.type === "video/webm" || file.name.endsWith(".webm");

  if (!isWebP && !isWebM) {
    return NextResponse.json(
      { error: "Only WebP images and WebM videos are accepted." },
      { status: 415 }
    );
  }

  return NextResponse.json(
    {
      message: "Media accepted in standard format",
      filename: file.name,
      mimeType: isWebP ? "image/webp" : "video/webm",
      size: file.size,
    },
    { status: 201 }
  );
}
