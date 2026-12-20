import { NextResponse } from "next/server";
import { getCurrentUserProfile, type AuthUserProfile } from "@/lib/auth-server";
import type { UserRole } from "@/lib/auth";
import { isPreviewMode, PREVIEW_CLIENT_ID, PREVIEW_CREATOR_ID } from "@/lib/preview-data";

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
  if (isPreviewMode()) {
    return {
      profile: {
        id: PREVIEW_CLIENT_ID,
        email: "preview.client@wellcraft.local",
        fullName: "Preview Client",
        role: "client",
        signupRole: "client",
        emailVerified: true,
      },
    };
  }
  const profile = await getCurrentUserProfile();
  if (!profile) return { error: unauthorized() };
  if (!profile.emailVerified) return { error: unauthorized("Please verify your email first.") };
  if (!profile.role) return { error: forbidden("Complete onboarding before using this API.") };
  return { profile };
}

export async function requireApiRole(role: UserRole): Promise<ApiGuardResult> {
  if (isPreviewMode()) {
    const isClient = role === "client";
    return {
      profile: {
        id: isClient ? PREVIEW_CLIENT_ID : PREVIEW_CREATOR_ID,
        email: isClient ? "preview.client@wellcraft.local" : "preview.creator@wellcraft.local",
        fullName: isClient ? "Preview Client" : "Aarav Mehta",
        role,
        signupRole: role,
        emailVerified: true,
      },
    };
  }
  const result = await requireApiAuth();
  if (result.error) return result;
  if (result.profile.role !== role) return { error: forbidden() };
  return result;
}
