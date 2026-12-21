import { redirect } from "next/navigation";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { dashboardForRole, isUserRole, withNext, type UserRole } from "@/lib/auth";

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
  const profile = await getCurrentUserProfile();
  if (!profile) redirect("/auth");
  if (!profile.emailVerified) redirect("/auth?verify=1");
  if (!profile.role) redirect("/onboarding");
  return profile;
}

export async function requireRole(role: UserRole): Promise<AuthUserProfile> {
  const profile = await requireAuthenticatedUser();
  if (profile.role !== role) redirect(dashboardForRole(profile.role));
  return profile;
}

/** Used by onboarding when a verified user has no profile row yet. */
export async function requireOnboardingUser(): Promise<AuthUserProfile> {
  const profile = await getCurrentUserProfile();
  if (!profile) redirect("/auth");
  if (!profile.emailVerified) redirect("/auth?verify=1");
  if (profile.role) redirect(dashboardForRole(profile.role));
  return profile;
}

export function onboardingPathFor(next: string) {
  return withNext("/onboarding", next);
}
