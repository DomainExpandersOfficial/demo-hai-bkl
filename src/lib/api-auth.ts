import { NextResponse } from "next/server";
import { getCurrentUserProfile, type AuthUserProfile } from "@/lib/auth-server";
import type { UserRole } from "@/lib/auth";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";

type ApiGuardResult =
  | { profile: AuthUserProfile; error?: never }
  | { profile?: never; error: NextResponse };

function unauthorized(message = "Authentication required.") {
  return NextResponse.json({ error: message }, { status: 401 });
}

function forbidden(message = "You do not have access to this resource.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

/**
 * Independent API-layer guard. It calls Supabase getUser() from cookies and
 * never trusts a role header, query parameter or request body.
 */
export async function requireApiAuth(): Promise<ApiGuardResult> {
  const profile = await getCurrentUserProfile();
  if (!profile) return { error: unauthorized() };
  if (!profile.emailVerified) return { error: unauthorized("Please verify your email first.") };
  if (!profile.role) return { error: forbidden("Complete onboarding before using this API.") };
  return { profile };
}

export async function requireApiRole(role: UserRole): Promise<ApiGuardResult> {
  const result = await requireApiAuth();
  if (result.error) return result;
  if (result.profile.role !== role) return { error: forbidden() };
  return result;
}

/** Ensures API write routes fail cleanly with 503 instead of throwing when Supabase is unconfigured. */
export async function requireApiSupabase() {
  if (!isServerSupabaseConfigured()) {
    return {
      error: NextResponse.json(
        { error: "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment." },
        { status: 503 }
      ),
    };
  }
  return { supabase: await createServerSupabaseClient() };
}
