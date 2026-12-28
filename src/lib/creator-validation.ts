import { CREATOR_CATEGORIES } from "@/types";

export function readText(value: unknown, max = 2000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function readSafeUrl(value: unknown, max = 1000): string {
  const text = readText(value, max);
  if (!text) return "";
  try {
    const parsed = new URL(text);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return text;
  } catch {
    // Reject malformed URLs and non-http(s) schemes such as javascript:/data:.
  }
  return "";
}

export function readRequiredText(value: unknown, max: number, label: string) {
  const text = readText(value, max);
  if (!text) return { error: `${label} is required.` };
  return { text };
}

export function readStringList(value: unknown, maxItems = 30, maxLength = 80): string[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  const seen = new Set<string>();
  const list: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const clean = item.trim().slice(0, maxLength);
    if (!clean || seen.has(clean.toLowerCase())) continue;
    seen.add(clean.toLowerCase());
    list.push(clean);
    if (list.length >= maxItems) break;
  }
  return list;
}

export function readCategory(value: unknown): string {
  const text = readText(value, 80);
  return (CREATOR_CATEGORIES as readonly string[]).includes(text) ? text : "";
}

export function readPrice(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(readText(value, 20));
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100) / 100;
}

export function readPositiveInt(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(readText(value, 20));
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

export function readBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1" || value === 1) return true;
  if (value === "false" || value === "0" || value === 0) return false;
  return fallback;
}

export const BOOKING_STATUSES = [
  "pending",
  "accepted",
  "rejected",
  "in_progress",
  "completed",
  "cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** Mirrors the database transition trigger. Creator and client powers differ. */
export const CREATOR_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ["accepted", "rejected", "cancelled"],
  accepted: ["in_progress", "completed", "cancelled"],
  rejected: [],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const CLIENT_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ["cancelled"],
  accepted: ["cancelled"],
  rejected: [],
  in_progress: ["cancelled"],
  completed: [],
  cancelled: [],
};

export function readLeadStatus(value: unknown): BookingStatus | "" {
  const text = readText(value, 30);
  return BOOKING_STATUSES.includes(text as BookingStatus) ? (text as BookingStatus) : "";
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function readBudget(value: unknown, fallback: number | null = null) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return null;
    return Math.round(value * 100) / 100;
  }
  const raw = readText(value, 30);
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100) / 100;
}

/** Accepts yyyy-mm-dd only; rejects impossible dates. */
export function readDeadline(value: unknown): string | null {
  const raw = readText(value, 20);
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const date = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) return null;
  return raw;
}

export function readRating(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(readText(value, 5));
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 5 ? parsed : null;
}

export function readMessageBody(value: unknown) {
  if (typeof value !== "string") return { error: "Message is required." };
  const text = value.trim();
  if (!text) return { error: "Message is required." };
  if (text.length > 4000) return { error: "Message must be 4000 characters or fewer." };
  return { text };
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  );
}
