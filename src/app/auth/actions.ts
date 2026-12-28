"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { getCurrentUserProfile } from "@/lib/auth-server";
import {
  dashboardForRole,
  isUserRole,
  safeNextForRole,
  safeNextPath,
  withNext,
  type UserRole,
} from "@/lib/auth";

export interface AuthActionState {
  ok: boolean;
  message: string;
  next?: string;
  verification?: boolean;
  needsVerification?: boolean;
}

const CONFIG_ERROR: AuthActionState = {
  ok: false,
  message:
    "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment.",
};

function isLocalhostUrl(value: string) {
  try {
    const { hostname } = new URL(value);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0";
  } catch {
    return true;
  }
}

function siteUrl() {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  const isVercel = Boolean(process.env.VERCEL);

  if (configured) {
    try {
      const origin = new URL(configured).origin;
      if (!isVercel || !isLocalhostUrl(origin)) return origin;
    } catch {
      // Ignore malformed env value and fall through to platform origin.
    }
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

function formatAuthError(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Double-check your details or reset your password.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please verify your email address from the link in your inbox before signing in.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Too many attempts right now. Please wait a minute and try again.";
  }
  return message;
}

function fail(message: string): AuthActionState {
  return { ok: false, message };
}

function readRole(value: FormDataEntryValue | null): UserRole {
  return value === "creator" ? "creator" : "client";
}

export async function signUpAction(
  _previous: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isServerSupabaseConfigured()) return CONFIG_ERROR;

  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const role = readRole(formData.get("role"));
  const next = safeNextForRole(formData.get("next"), role);

  if (!fullName || fullName.length < 2) return fail("Please enter your full name (at least 2 characters).");
  if (fullName.length > 80) return fail("Full name must be 80 characters or fewer.");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email address.");
  if (password.length < 6) return fail("Password must be at least 6 characters.");
  if (password !== confirmPassword) return fail("Passwords do not match.");

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, role },
      emailRedirectTo: `${siteUrl()}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ""}`,
    },
  });

  if (error) return fail(formatAuthError(error.message));

  // Email confirmation disabled: Supabase returns a session immediately.
  if (data.session) {
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: "Account created. Welcome to WellCraft.",
      next: next || dashboardForRole(role),
    };
  }

  return {
    ok: true,
    verification: true,
    message: "Check your email to verify your account before signing in.",
  };
}

/**
 * Checks whether the account from the pending "Check your inbox" screen is
 * verified yet. If verified (either via another tab's cookie OR via signing in
 * with the same in-memory credentials once Supabase marks email_confirmed_at),
 * returns the destination so the original tab logs in automatically.
 */
export async function checkVerificationStatusAction(
  email: string,
  password: string,
  wantedNextRaw = ""
): Promise<{ verified: boolean; next?: string; rateLimited?: boolean }> {
  if (!isServerSupabaseConfigured()) return { verified: false };

  const cleanEmail = (email ?? "").trim().toLowerCase();
  const wantedNext = safeNextPath(wantedNextRaw);
  const supabase = await createServerSupabaseClient();

  // Path 1: User opened the email link in another tab of the same browser (shared cookie).
  const {
    data: { user: cookieUser },
  } = await supabase.auth.getUser();

  let activeUser =
    cookieUser && cookieUser.email_confirmed_at && (!cleanEmail || cookieUser.email?.toLowerCase() === cleanEmail)
      ? cookieUser
      : null;

  // Path 2: User verified on another device (phone / separate browser) — sign in silently
  // using the credentials still held in React memory on the waiting screen.
  if (!activeUser && /^\S+@\S+\.\S+$/.test(cleanEmail) && password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes("rate limit") || lower.includes("too many requests")) {
        return { verified: false, rateLimited: true };
      }
    } else if (data.user?.email_confirmed_at) {
      activeUser = data.user;
    } else if (data.session) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    }
  }

  if (!activeUser) return { verified: false };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", activeUser.id)
    .maybeSingle();

  revalidatePath("/", "layout");
  const role = isUserRole(profile?.role) ? profile.role : null;

  return {
    verified: true,
    next: role
      ? safeNextForRole(wantedNext, role) || dashboardForRole(role)
      : withNext("/onboarding", wantedNext),
  };
}

export async function signInAction(
  _previous: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isServerSupabaseConfigured()) return CONFIG_ERROR;

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const wantedNext = safeNextPath(formData.get("next"));

  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email address.");
  if (!password) return fail("Enter your password.");

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return fail(formatAuthError(error.message));

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return fail("We could not validate your session. Please try again.");

  if (!user.email_confirmed_at) {
    await supabase.auth.signOut();
    return {
      ok: false,
      needsVerification: true,
      message: "Please verify your email before signing in. You can resend the link below.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  revalidatePath("/", "layout");

  const role = isUserRole(profile?.role) ? profile.role : null;

  return {
    ok: true,
    message: "Signed in successfully.",
    next: role
      ? safeNextForRole(wantedNext, role) || dashboardForRole(role)
      : withNext("/onboarding", wantedNext),
  };
}

export async function signOutAction(): Promise<AuthActionState> {
  if (!isServerSupabaseConfigured()) return CONFIG_ERROR;

  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");

  return { ok: true, message: "Signed out.", next: "/" };
}

export async function resendVerificationAction(
  _previous: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isServerSupabaseConfigured()) return CONFIG_ERROR;

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const wantedNext = safeNextPath(formData.get("next"));
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email address first.");

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/callback${wantedNext ? `?next=${encodeURIComponent(wantedNext)}` : ""}`,
    },
  });

  if (error) return fail(formatAuthError(error.message));

  return {
    ok: true,
    message: "Verification email sent. Check your inbox and spam folder.",
  };
}

export async function requestPasswordResetAction(
  _previous: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isServerSupabaseConfigured()) return CONFIG_ERROR;

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email address.");

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent("/auth/reset-password")}`,
  });

  if (error) return fail(formatAuthError(error.message));

  return {
    ok: true,
    message: "If an account exists for that email, a reset link is on its way.",
  };
}

export async function updatePasswordAction(
  _previous: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isServerSupabaseConfigured()) return CONFIG_ERROR;

  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 6) return fail("Password must be at least 6 characters.");
  if (password !== confirmPassword) return fail("Passwords do not match.");

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return fail("Your reset session expired. Request a new reset link.");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return fail(formatAuthError(error.message));

  // Sign out the recovery session so the user re-authenticates cleanly with the new password.
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "Password updated. You can now sign in.",
    next: "/auth?reset=1",
  };
}

/**
 * Secure onboarding: the role is taken from the Auth user metadata written by
 * signUpAction, never from hidden form data. The DB trigger/RLS policy is the
 * final authority for the stored role.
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
