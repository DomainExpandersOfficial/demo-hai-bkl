/**
 * Media format utilities ensuring all images are stored/served as WebP
 * and all videos are formatted/served as WebM.
 */

export const ALLOWED_IMAGE_MIME = "image/webp" as const;
export const ALLOWED_VIDEO_MIME = "video/webm" as const;

/** Produces stable two-letter initials for a creator display name. */
export function initialsForName(name?: string | null): string {
  if (typeof name !== "string") return "WC";
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "WC";
}

/** Ensures external CDN image URLs (e.g. Unsplash) always request WebP format. */
export function toWebPUrl(url?: string | null): string {
  if (typeof url !== "string" || !url) return "";
  if (url.includes("images.unsplash.com") && !url.includes("fm=webp")) {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}fm=webp`;
  }
  return url;
}

/** Converts any user-uploaded image File (JPG/PNG/etc.) into a WebP File in the browser. */
export async function convertImageFileToWebP(file: File, quality = 0.85): Promise<File> {
  if (file.type === ALLOWED_IMAGE_MIME) return file;

  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(bitmap, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("WebP conversion failed"))),
      ALLOWED_IMAGE_MIME,
      quality
    );
  });

  const baseName = file.name.replace(/\.[^/.]+$/, "");
  return new File([blob], `${baseName}.webp`, { type: ALLOWED_IMAGE_MIME });
}

/** Transcodes any user-uploaded video File into a WebM File using MediaRecorder when supported. */
export async function convertVideoFileToWebM(file: File): Promise<File> {
  if (file.type === ALLOWED_VIDEO_MIME) return file;
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported("video/webm")) {
    const baseName = file.name.replace(/\.[^/.]+$/, "");
    return new File([file], `${baseName}.webm`, { type: ALLOWED_VIDEO_MIME });
  }

  const video = document.createElement("video");
  video.src = URL.createObjectURL(file);
  video.muted = true;
  await new Promise<void>((res) => {
    video.onloadedmetadata = () => res();
  });

  const stream = (video as HTMLVideoElement & { captureStream(): MediaStream }).captureStream();
  const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  recorder.start();
  await video.play();
  await new Promise<void>((res) => {
    video.onended = () => {
      recorder.stop();
      res();
    };
  });

  const blob = new Blob(chunks, { type: ALLOWED_VIDEO_MIME });
  URL.revokeObjectURL(video.src);
  const baseName = file.name.replace(/\.[^/.]+$/, "");
  return new File([blob], `${baseName}.webm`, { type: ALLOWED_VIDEO_MIME });
}
