import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/auth";

export const OTP_TTL_MINUTES = 10;
export const OTP_COOLDOWN_SECONDS = 60;
export const OTP_MAX_PER_WINDOW = 5;
export const OTP_WINDOW_MINUTES = 15;
const BRIDGE_TTL_MS = 60 * 1000;

export function normalizeEmail(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidOtpCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}

export function generateOtpCode(): string {
  return String(randomInt(100000, 1000000));
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET is missing or too short (set a 32+ char random string).");
  }
  return secret;
}

export function hashOtpCode(email: string, code: string): string {
  return createHmac("sha256", getAuthSecret())
    .update(`${normalizeEmail(email)}:${code.trim()}`)
    .digest("hex");
}

interface BridgePayload {
  id: string;
  email: string;
  name: string;
  role: UserRole | null;
  exp: number;
}

/** Short-lived HMAC ticket linking a verified OTP to the Auth.js JWT callback. */
export function signAuthBridgeToken(user: Omit<BridgePayload, "exp">): string {
  const payload: BridgePayload = { ...user, exp: Date.now() + BRIDGE_TTL_MS };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", getAuthSecret()).update(`bridge:${encoded}`).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAuthBridgeToken(token: string): BridgePayload | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expected = createHmac("sha256", getAuthSecret()).update(`bridge:${encoded}`).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as BridgePayload;
    if (!payload?.id || !payload?.email || !Number.isFinite(payload.exp) || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendOtpEmail(options: {
  to: string;
  code: string;
  intent: "login" | "signup";
}): Promise<void> {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  const user = process.env.SMTP_USER;
  const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
  const from = process.env.SMTP_FROM || `WellCraft <${user}>`;

  if (!user || !pass) {
    throw new Error("Email delivery is not configured. Add SMTP_USER and SMTP_PASS to your environment.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  const actionLabel =
    options.intent === "signup" ? "verify your new WellCraft account" : "sign in to WellCraft";

  await transporter.sendMail({
    from,
    to: options.to,
    subject: `${options.code} is your WellCraft verification code`,
    text: `Use this 6-digit code to ${actionLabel}:\n\n${options.code}\n\nThis code expires in ${OTP_TTL_MINUTES} minutes. If you did not request it, ignore this email.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;background:#0a0a0a;color:#ffffff;padding:32px;border-radius:16px;max-width:480px;margin:0 auto;">
        <p style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#a974ff;margin:0 0 12px;">WellCraft Security</p>
        <h1 style="font-size:22px;margin:0 0 12px;color:#ffffff;">Your verification code</h1>
        <p style="font-size:14px;line-height:1.6;color:#b3b3b3;margin:0 0 24px;">
          Enter this 6-digit code to ${actionLabel}. It expires in <strong>${OTP_TTL_MINUTES} minutes</strong>.
        </p>
        <div style="background:#141414;border:1px solid #2a2a2a;border-radius:12px;padding:18px;text-align:center;font-size:32px;font-weight:800;letter-spacing:0.32em;color:#ffffff;margin-bottom:24px;">
          ${options.code}
        </div>
        <p style="font-size:12px;color:#737373;margin:0;">
          If you didn&apos;t request this code, you can safely ignore this email. Never share this code with anyone.
        </p>
      </div>
    `,
  });
}

export async function findOrCreateAuthUser(options: {
  email: string;
  fullName?: string;
  role?: UserRole;
}): Promise<{ id: string; email: string }> {
  const admin = createAdminSupabaseClient();
  const cleanEmail = normalizeEmail(options.email);

  const { data: existingRows, error: lookupError } = await admin.rpc("find_auth_user_by_email", {
    p_email: cleanEmail,
  });

  if (lookupError) throw new Error(lookupError.message);

  const existing = Array.isArray(existingRows) ? existingRows[0] : null;
  if (existing?.id) {
    if (!existing.email_confirmed_at) {
      await admin.auth.admin.updateUserById(existing.id, { email_confirm: true });
    }
    return { id: existing.id, email: existing.email || cleanEmail };
  }

  const cleanName =
    (options.fullName || "").trim().slice(0, 80) || cleanEmail.split("@")[0] || "WellCraft User";
  const role: UserRole = options.role === "creator" ? "creator" : "client";

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: cleanEmail,
    email_confirm: true,
    user_metadata: { full_name: cleanName, role },
  });

  if (createError || !created.user) {
    throw new Error(createError?.message || "Could not create user account.");
  }

  return { id: created.user.id, email: created.user.email || cleanEmail };
}
