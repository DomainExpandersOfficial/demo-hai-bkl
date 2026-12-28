import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isAdminSupabaseConfigured } from "@/lib/supabase/admin";
import {
  generateOtpCode,
  hashOtpCode,
  isSmtpConfigured,
  isValidEmail,
  normalizeEmail,
  OTP_COOLDOWN_SECONDS,
  OTP_MAX_PER_WINDOW,
  OTP_TTL_MINUTES,
  OTP_WINDOW_MINUTES,
  sendOtpEmail,
} from "@/lib/otp";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isAdminSupabaseConfigured()) {
    console.error("[otp/send] Admin Supabase client is not configured.");
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable." },
      { status: 503 }
    );
  }
  if (!isSmtpConfigured()) {
    console.error("[otp/send] SMTP credentials are not configured.");
    return NextResponse.json(
      { error: "Email delivery service is temporarily unavailable." },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email = normalizeEmail(body.email);
  const intent: "login" | "signup" = body.intent === "signup" ? "signup" : "login";
  const fullName = String(body.fullName ?? "").trim().slice(0, 80);
  const role: "client" | "creator" = body.role === "creator" ? "creator" : "client";

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (intent === "signup" && fullName.length < 2) {
    return NextResponse.json({ error: "Enter your full name (at least 2 characters)." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();

  // Opportunistic cleanup of expired OTP rows to keep table compact.
  await admin
    .from("email_otps")
    .delete()
    .lt("expires_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());

  // Enforce resend cooldown & per-email window cap (works across serverless instances).
  const windowSince = new Date(Date.now() - OTP_WINDOW_MINUTES * 60 * 1000).toISOString();
  const { data: recent, error: recentError } = await admin
    .from("email_otps")
    .select("created_at")
    .eq("email", email)
    .gte("created_at", windowSince)
    .order("created_at", { ascending: false })
    .limit(OTP_MAX_PER_WINDOW + 1);

  if (recentError) {
    return NextResponse.json({ error: "Could not check OTP limits." }, { status: 500 });
  }

  if (recent && recent.length > 0) {
    const lastMs = new Date(recent[0].created_at).getTime();
    const waitSec = Math.ceil((lastMs + OTP_COOLDOWN_SECONDS * 1000 - Date.now()) / 1000);
    if (waitSec > 0) {
      return NextResponse.json(
        { error: `Please wait ${waitSec}s before requesting another code.`, retryAfter: waitSec },
        { status: 429 }
      );
    }
    if (recent.length >= OTP_MAX_PER_WINDOW) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please try again in 15 minutes." },
        { status: 429 }
      );
    }
  }

  let codeHash: string;
  const code = generateOtpCode();
  try {
    codeHash = hashOtpCode(email, code);
  } catch (err) {
    console.error("[otp/send] Secret config error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable." },
      { status: 503 }
    );
  }

  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();

  const { data: inserted, error: insertError } = await admin
    .from("email_otps")
    .insert({
      email,
      code_hash: codeHash,
      intent,
      full_name: fullName,
      role,
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    return NextResponse.json({ error: "Could not create verification code." }, { status: 500 });
  }

  try {
    await sendOtpEmail({ to: email, code, intent });
  } catch (err) {
    // Delete unsent code so failed SMTP attempts don't lock out the user.
    await admin.from("email_otps").delete().eq("id", inserted.id);
    const msg = err instanceof Error ? err.message : "Could not send email.";
    console.error("[otp/send] SMTP error:", msg);
    return NextResponse.json(
      { error: "Failed to send verification email. Check SMTP credentials and try again." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    cooldownSeconds: OTP_COOLDOWN_SECONDS,
    expiresInMinutes: OTP_TTL_MINUTES,
    message: `6-digit code sent to ${email}.`,
  });
}
