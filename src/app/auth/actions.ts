"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { getCurrentUserProfile } from "@/lib/auth-server";
import {
  dashboardForRole,
  isUserRole,
  safeNextForRole,
} from "@/lib/auth";

export interface AuthActionState {
  ok: boolean;
  message: string;
  next?: string;
}

const CONFIG_ERROR: AuthActionState = {
  ok: false,
  message:
    "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment.",
};

function fail(message: string): AuthActionState {
  return { ok: false, message };
}

export async function signOutAction(): Promise<AuthActionState> {
  if (!isServerSupabaseConfigured()) return CONFIG_ERROR;

  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");

  return { ok: true, message: "Signed out.", next: "/" };
}

/**
 * Secure onboarding: the role is taken from the Auth user metadata, never from
 * hidden form data. The DB trigger/RLS policy is the final authority.
 */
export async function completeProfileAction(
  _previous: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isServerSupabaseConfigured()) return CONFIG_ERROR;

  const sessionUser = await getCurrentUserProfile();
  if (!sessionUser) return fail("Your session expired. Please sign in again.");
  if (!sessionUser.emailVerified) return fail("Please verify your email first.");
  if (sessionUser.role) {
    return { ok: true, message: "Profile already ready.", next: dashboardForRole(sessionUser.role) };
  }
  if (!sessionUser.signupRole) {
    return fail("This account has no valid role. Please sign up again.");
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  if (!fullName || fullName.length < 2) return fail("Please enter your full name (at least 2 characters).");
  if (fullName.length > 80) return fail("Full name must be 80 characters or fewer.");

  const supabase = await createServerSupabaseClient();
  const role = sessionUser.signupRole;

  const { error: insertError } = await supabase.from("profiles").insert({
    id: sessionUser.id,
    full_name: fullName,
    role,
  });

  if (insertError && insertError.code !== "23505") {
    return fail(insertError.message);
  }

  if (insertError?.code === "23505") {
    // Existing profile: only allow the full name to change. Role stays DB-owned.
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ full_name: fullName })
      .eq("id", sessionUser.id);

    if (updateError) return fail(updateError.message);
  }

  const { data: savedProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", sessionUser.id)
    .maybeSingle();

  const finalRole = isUserRole(savedProfile?.role) ? savedProfile.role : role;

  if (finalRole === "creator") {
    // Ensure new creators appear publicly right away without waiting for manual studio save.
    await supabase
      .from("creator_profiles")
      .upsert(
        { id: sessionUser.id, full_name: fullName },
        { onConflict: "id", ignoreDuplicates: true }
      );
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "Profile ready.",
    next: safeNextForRole(formData.get("next"), finalRole) || dashboardForRole(finalRole),
  };
}
