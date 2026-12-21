import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { isUserRole, safeNextForRole, safeNextPath, withNext, dashboardForRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const requestedNext = safeNextPath(url.searchParams.get("next"));
  const errorDescription = url.searchParams.get("error_description");

  const isRecovery = type === "recovery" || requestedNext === "/auth/reset-password";

  if (!isServerSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/auth?verify=1", request.url));
  }

  if (!code && !tokenHash) {
    const dest = isRecovery
      ? `/auth?mode=forgot&message=${encodeURIComponent(errorDescription ?? "Invalid or expired reset link. Request a new one.")}`
      : `/auth?verify=1&message=${encodeURIComponent(errorDescription ?? "Invalid or expired verification link.")}`;
    return NextResponse.redirect(new URL(dest, request.url));
  }

  const supabase = await createServerSupabaseClient();
  const otpType =
    type === "recovery"
      ? "recovery"
      : type === "magiclink"
        ? "magiclink"
        : type === "signup"
          ? "signup"
          : "email";

  const verifyResult = tokenHash
    ? await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: otpType,
      })
    : await supabase.auth.exchangeCodeForSession(code!);

  if (verifyResult.error) {
    const dest = isRecovery
      ? `/auth?mode=forgot&message=${encodeURIComponent(verifyResult.error.message)}`
      : `/auth?verify=1&message=${encodeURIComponent(verifyResult.error.message)}`;
    return NextResponse.redirect(new URL(dest, request.url));
  }

  const user = verifyResult.data.user;
  let destination = requestedNext || "/auth";

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (isRecovery) {
      destination = "/auth/reset-password?reset=1";
    } else if (!profile || !isUserRole(profile.role)) {
      destination = withNext("/onboarding", requestedNext);
    } else {
      destination = safeNextForRole(requestedNext, profile.role) || dashboardForRole(profile.role);
    }
  }

  return NextResponse.redirect(new URL(destination, request.url));
}
