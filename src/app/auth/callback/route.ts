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

  if (!isServerSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/auth?verify=1", request.url));
  }

  if (!code && !tokenHash) {
    return NextResponse.redirect(
      new URL(`/auth?verify=1&message=${encodeURIComponent(errorDescription ?? "Invalid auth link.")}`, request.url)
    );
  }

  const supabase = await createServerSupabaseClient();

  const verifyResult = tokenHash
    ? await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: type === "recovery" ? "recovery" : type === "magiclink" ? "magiclink" : "email",
      })
    : await supabase.auth.exchangeCodeForSession(code!);

  if (verifyResult.error) {
    return NextResponse.redirect(
      new URL(`/auth?verify=1&message=${encodeURIComponent(verifyResult.error.message)}`, request.url)
    );
  }

  const user = verifyResult.data.user;
  let destination = requestedNext || "/auth";

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (type === "recovery" || requestedNext === "/auth/reset-password") {
      destination = "/auth/reset-password?reset=1";
    } else if (!profile || !isUserRole(profile.role)) {
      destination = withNext("/onboarding", requestedNext);
    } else {
      destination = safeNextForRole(requestedNext, profile.role) || dashboardForRole(profile.role);
    }
  }

  return NextResponse.redirect(new URL(destination, request.url));
}
