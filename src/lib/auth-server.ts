import { redirect } from "next/navigation";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { dashboardForRole, isUserRole, withNext, type UserRole } from "@/lib/auth";
import { isPreviewMode, PREVIEW_CLIENT_ID, PREVIEW_CREATOR_ID } from "@/lib/preview-data";

export interface AuthUserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole | null;
  /** Role supplied at signup, read from the Auth user. Never from form data. */
  signupRole: UserRole | null;
  emailVerified: boolean;
}

export async function getCurrentUserProfile(): Promise<AuthUserProfile | null> {
  if (isPreviewMode()) {
    // Default preview identity (client). Role-specific pages use requireRole() which overrides.
    return {
      id: PREVIEW_CLIENT_ID,
      email: "preview.client@wellcraft.local",
      fullName: "Preview Client",
      role: "client",
      signupRole: "client",
      emailVerified: true,
    };
  }
  if (!isServerSupabaseConfigured()) return null;

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  // getUser() validates the token with Supabase. Expired/invalid sessions land here.
  if (error || !user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  const metadataRole = user.user_metadata?.role;
  const metadataName = user.user_metadata?.full_name;

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name ?? (typeof metadataName === "string" ? metadataName : "there"),
    role: isUserRole(profile?.role) ? profile.role : null,
    signupRole: isUserRole(metadataRole) ? metadataRole : null,
    emailVerified: Boolean(user.email_confirmed_at),
  };
}

export async function requireAuthenticatedUser(): Promise<AuthUserProfile> {
  if (isPreviewMode()) {
    return {
      id: PREVIEW_CLIENT_ID,
      email: "preview.client@wellcraft.local",
      fullName: "Preview Client",
      role: "client" as UserRole,
      signupRole: "client" as UserRole,
      emailVerified: true,
    };
  }
  const profile = await getCurrentUserProfile();
  if (!profile) redirect("/auth");
  if (!profile.emailVerified) redirect("/auth?verify=1");
  if (!profile.role) redirect("/onboarding");
  return profile;
}

export async function requireRole(role: UserRole): Promise<AuthUserProfile> {
  if (isPreviewMode()) {
    const isClient = role === "client";
    return {
      id: isClient ? PREVIEW_CLIENT_ID : PREVIEW_CREATOR_ID,
      email: isClient ? "preview.client@wellcraft.local" : "preview.creator@wellcraft.local",
      fullName: isClient ? "Preview Client" : "Aarav Mehta",
      role,
      signupRole: role,
      emailVerified: true,
    };
  }
  const profile = await requireAuthenticatedUser();
  if (profile.role !== role) redirect(dashboardForRole(profile.role));
  return profile;
}

/** Used by onboarding when a verified user has no profile row yet. */
export async function requireOnboardingUser(): Promise<AuthUserProfile> {
  if (isPreviewMode()) {
    return {
      id: PREVIEW_CLIENT_ID,
      email: "preview.client@wellcraft.local",
      fullName: "Preview Client",
      role: "client" as UserRole,
      signupRole: "client" as UserRole,
      emailVerified: true,
    };
  }
  const profile = await getCurrentUserProfile();
  if (!profile) redirect("/auth");
  if (!profile.emailVerified) redirect("/auth?verify=1");
  if (profile.role) redirect(dashboardForRole(profile.role));
  return profile;
}

export function onboardingPathFor(next: string) {
  return withNext("/onboarding", next);
}
