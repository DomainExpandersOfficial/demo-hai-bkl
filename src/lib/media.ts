/**
 * Media format utilities ensuring all images are stored/served as real WebP
 * and all videos are stored/served as real WebM.
 */

export const ALLOWED_IMAGE_MIME = "image/webp" as const;
export const ALLOWED_VIDEO_MIME = "video/webm" as const;
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
export const MAX_SHOWCASE_BYTES = 50 * 1024 * 1024;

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

/** Checks RIFF....WEBP magic bytes so renamed non-WebP files are rejected. */
export function isRealWebPBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  return (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  );
}

/** Checks EBML magic bytes (0x1A 0x45 0xDF 0xA3) used by WebM/Matroska containers. */
export function isRealWebMBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  );
}

async function readHeadBytes(file: File, length = 16): Promise<Uint8Array> {
  const buf = await file.slice(0, length).arrayBuffer();
  return new Uint8Array(buf);
}

/** Converts any browser-readable image File (JPG/PNG/AVIF/WebP) into a real WebP File. */
export async function convertImageFileToWebP(
  file: File,
  quality = 0.85,
  maxDimension = 1600
): Promise<File> {
  if (!file.size) throw new Error("Selected image file is empty.");

  const head = await readHeadBytes(file);
  const alreadyRealWebP = isRealWebPBytes(head);

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Could not read this image. Please choose a valid JPG, PNG, or WebP file.");
  });

  try {
    const largest = Math.max(bitmap.width, bitmap.height);
    // Keep already-valid WebP untouched when it already fits cleanly within maxDimension.
    if (alreadyRealWebP && largest <= maxDimension && file.size <= MAX_AVATAR_BYTES) {
      return file.type === ALLOWED_IMAGE_MIME
        ? file
        : new File([file], `${file.name.replace(/\.[^/.]+$/, "") || "image"}.webp`, {
            type: ALLOWED_IMAGE_MIME,
          });
    }

    const scale = largest > maxDimension ? maxDimension / largest : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("WebP conversion failed."))),
        ALLOWED_IMAGE_MIME,
        quality
      );
    });

    if (blob.type !== ALLOWED_IMAGE_MIME || blob.size === 0) {
      throw new Error("Your browser could not encode WebP. Please upload a .webp file.");
    }

    const baseName = file.name.replace(/\.[^/.]+$/, "") || "image";
    return new File([blob], `${baseName}.webp`, { type: ALLOWED_IMAGE_MIME });
  } finally {
    bitmap.close();
  }
}

function pickSupportedWebMMime(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  return candidates.find((mime) => MediaRecorder.isTypeSupported(mime)) ?? null;
}

/** Validates an existing WebM file or transcodes a browser-playable video into real WebM. */
export async function convertVideoFileToWebM(file: File): Promise<File> {
  if (!file.size) throw new Error("Selected video file is empty.");

  const head = await readHeadBytes(file);
  if (isRealWebMBytes(head)) {
    return file.type === ALLOWED_VIDEO_MIME
      ? file
      : new File([file], `${file.name.replace(/\.[^/.]+$/, "") || "video"}.webm`, {
          type: ALLOWED_VIDEO_MIME,
        });
  }

  const mimeType = pickSupportedWebMMime();
  if (!mimeType) {
    throw new Error("This browser cannot convert video to WebM. Please upload a .webm file directly.");
  }

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = objectUrl;
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Could not read this video file. Please upload a .webm video."));
    });

    const capture = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
    if (typeof capture !== "function") {
      throw new Error("This browser does not support video capture for WebM conversion. Please upload a .webm file.");
    }

    const stream = capture.call(video);
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: BlobPart[] = [];

    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onerror = () => reject(new Error("WebM recording failed. Please upload a .webm file."));
      recorder.onstop = () => {
        const out = new Blob(chunks, { type: ALLOWED_VIDEO_MIME });
        if (!out.size) reject(new Error("Converted WebM video was empty. Please upload a .webm file."));
        else resolve(out);
      };
    });

    recorder.start(250);
    video.onended = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };
    video.onerror = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };

    await video.play().catch(() => {
      if (recorder.state !== "inactive") recorder.stop();
      throw new Error("Could not play this video for WebM conversion. Please upload a .webm file.");
    });

    const blob = await stopped;
    const baseName = file.name.replace(/\.[^/.]+$/, "") || "video";
    return new File([blob], `${baseName}.webm`, { type: ALLOWED_VIDEO_MIME });
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

export function friendlyUploadError(error: unknown, fallback = "Upload failed. Please try again."): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (!raw) return fallback;
  if (raw.toLowerCase().includes("failed to fetch")) {
    return "Upload failed — check your connection or make sure the server is running, then try again.";
  }
  return raw;
}
