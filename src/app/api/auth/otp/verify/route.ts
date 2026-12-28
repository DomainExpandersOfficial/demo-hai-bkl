import { createServerClient } from "@supabase/ssr";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabaseClient, isAdminSupabaseConfigured } from "@/lib/supabase/admin";
import {
  findOrCreateAuthUser,
  hashOtpCode,
  isValidEmail,
  isValidOtpCode,
  normalizeEmail,
  signAuthBridgeToken,
} from "@/lib/otp";
import { dashboardForRole, isUserRole, safeNextForRole, safeNextPath, withNext, type UserRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const REASON_MESSAGES: Record<string, string> = {
  no_code: "No active verification code found. Request a new code.",
  expired: "This code has expired. Request a new 6-digit code.",
  too_many_attempts: "Too many incorrect attempts. Request a new code.",
  invalid: "Incorrect 6-digit code. Please double-check and try again.",
};

export async function POST(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || !isAdminSupabaseConfigured()) {
    console.error("[otp/verify] Supabase server auth env is incomplete.");
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable." },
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
  const code = String(body.code ?? "").trim();
  const wantedNext = safeNextPath(body.next);

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (!isValidOtpCode(code)) {
    return NextResponse.json({ error: "Enter the 6-digit verification code." }, { status: 400 });
  }

  let codeHash: string;
  try {
    codeHash = hashOtpCode(email, code);
  } catch (err) {
    console.error("[otp/verify] Secret config error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable." },
      { status: 503 }
    );
  }

  const admin = createAdminSupabaseClient();

  const { data: verifyRows, error: verifyError } = await admin.rpc("consume_email_otp", {
    p_email: email,
    p_code_hash: codeHash,
  });

  if (verifyError) {
    return NextResponse.json({ error: "Could not verify code." }, { status: 500 });
  }

  const result = Array.isArray(verifyRows) ? verifyRows[0] : null;
  if (!result?.ok) {
    const reason = String(result?.reason ?? "invalid");
    return NextResponse.json(
      { error: REASON_MESSAGES[reason] ?? REASON_MESSAGES.invalid },
      { status: 400 }
    );
  }

  let userInfo: { id: string; email: string };
  try {
    userInfo = await findOrCreateAuthUser({
      email,
      fullName: result.full_name ?? "",
      role: result.role === "creator" ? "creator" : "client",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not initialize account." },
      { status: 500 }
    );
  }

  // Mint a real Supabase RLS session invisibly (no email sent by Supabase) so all
  // existing auth.uid() RLS policies, Storage uploads, and Realtime chat keep working.
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: userInfo.email,
  });

  const tokenHash = linkData?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    return NextResponse.json(
      { error: "Could not establish database session." },
      { status: 500 }
    );
  }

  // Buffer Supabase SSR cookies so we can attach them cleanly onto the JSON NextResponse.
  const cookiesToSetBuffer: { name: string; value: string; options?: Parameters<NextResponse["cookies"]["set"]>[2] }[] = [];
  const ssrSupabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookies) {
        cookies.forEach((c) => cookiesToSetBuffer.push(c));
      },
    },
  });

  const { error: otpSessionError } = await ssrSupabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "email",
  });

  if (otpSessionError) {
    return NextResponse.json({ error: otpSessionError.message }, { status: 500 });
  }

  const { data: profileRow } = await admin
    .from("profiles")
    .select("full_name, role")
    .eq("id", userInfo.id)
    .maybeSingle();

  const role: UserRole | null = isUserRole(profileRow?.role) ? profileRow.role : null;
  const displayName =
    (profileRow?.full_name && String(profileRow.full_name).trim()) ||
    (result.full_name && String(result.full_name).trim()) ||
    userInfo.email.split("@")[0] ||
    "WellCraft User";

  const destination = !role
    ? withNext("/onboarding", wantedNext)
    : safeNextForRole(wantedNext, role) || dashboardForRole(role);

  const bridgeToken = signAuthBridgeToken({
    id: userInfo.id,
    email: userInfo.email,
    name: displayName,
    role,
  });

  if (role === "creator") {
    revalidatePath("/", "layout");
  }

  const response = NextResponse.json({
    ok: true,
    bridgeToken,
    next: destination,
    user: { id: userInfo.id, email: userInfo.email, name: displayName, role },
  });

  for (const cookie of cookiesToSetBuffer) {
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  }

  return response;
}
