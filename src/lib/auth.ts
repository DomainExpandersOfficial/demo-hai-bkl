export type UserRole = "client" | "creator";
export type AccessRole = UserRole | "guest";
export type RoutePolicy = "public" | "authenticated" | "onboarding" | "client" | "creator";

export function isUserRole(value: unknown): value is UserRole {
  return value === "client" || value === "creator";
}

export function dashboardForRole(role: UserRole | null | undefined) {
  return role === "creator" ? "/dashboard/freelancer" : "/dashboard/client";
}

export function isClientPath(pathname: string) {
  return pathname === "/dashboard/client" || pathname.startsWith("/dashboard/client/");
}

export function isCreatorPath(pathname: string) {
  return pathname === "/dashboard/freelancer" || pathname.startsWith("/dashboard/freelancer/");
}

/**
 * Single source of truth for route access. Dashboard sub-routes are included
 * via prefix matching, so future leads/profile/showcase pages inherit the
 * same protection automatically.
 */
export function routePolicyFor(pathname: string): RoutePolicy {
  if (pathname === "/onboarding") return "onboarding";
  if (isClientPath(pathname)) return "client";
  if (isCreatorPath(pathname)) return "creator";
  if (pathname === "/messages" || pathname.startsWith("/messages/")) return "authenticated";
  return "public";
}

export function canAccessRoute(policy: RoutePolicy, role: AccessRole) {
  if (policy === "public") return true;
  if (role === "guest") return false;
  if (policy === "authenticated" || policy === "onboarding") return true;
  return role === policy;
}

export function redirectPathForAccess(policy: RoutePolicy, role: AccessRole, requestedPath: string) {
  if (canAccessRoute(policy, role)) return "";
  if (role === "guest") return withNext("/auth", requestedPath);
  return dashboardForRole(role);
}

/**
 * Accepts only same-origin relative paths so a login link can never become an
 * open redirect to an external site.
 */
export function safeNextPath(value: unknown): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return "";
  }

  try {
    const parsed = new URL(raw, "http://wellcraft.local");
    if (parsed.origin !== "http://wellcraft.local") return "";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "";
  }
}

/** A post-login destination must also be valid for the authenticated DB role. */
export function safeNextForRole(value: unknown, role: UserRole | null): string {
  const next = safeNextPath(value);
  if (!next || !role) return "";

  let pathname = "";
  try {
    pathname = new URL(next, "http://wellcraft.local").pathname;
  } catch {
    return "";
  }

  const policy = routePolicyFor(pathname);
  if (policy === "onboarding") return "";
  if ((policy === "client" || policy === "creator") && policy !== role) return "";

  return next;
}

export function withNext(path: string, next: string) {
  if (!next) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}next=${encodeURIComponent(next)}`;
}
