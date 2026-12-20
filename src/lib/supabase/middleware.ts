import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  canAccessRoute,
  dashboardForRole,
  isUserRole,
  routePolicyFor,
  withNext,
  type UserRole,
} from "@/lib/auth";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function hasAuthCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.endsWith("-auth-token"));
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname, search } = request.nextUrl;
  const requestedPath = `${pathname}${search}`;
  const policy = routePolicyFor(pathname);

  const redirectTo = (path: string) => {
    const redirectResponse = NextResponse.redirect(new URL(path, request.url));
    // Carry refreshed/deleted auth cookies from getUser() into the redirect.
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  };

  // Local-only preview mode: allow browsing protected pages with mock data.
  // Never enable PREVIEW_MODE in production.
  if (process.env.PREVIEW_MODE === "true") {
    return response;
  }

  // Protected routes stay locked even when Supabase credentials are absent.
  if (!supabaseUrl || !supabaseAnonKey) {
    if (policy === "public") return response;
    const expired = hasAuthCookie(request);
    return redirectTo(withNext(expired ? "/auth?session=expired" : "/auth", requestedPath));
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (policy === "public") return response;

  if (!user) {
    const expired = hasAuthCookie(request);
    return redirectTo(withNext(expired ? "/auth?session=expired" : "/auth", requestedPath));
  }

  if (!user.email_confirmed_at) {
    return redirectTo(withNext("/auth?verify=1", requestedPath));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const role: UserRole | null = isUserRole(profile?.role) ? profile.role : null;

  if (!role) {
    if (policy === "onboarding") return response;
    return redirectTo(withNext("/onboarding", requestedPath));
  }

  if (policy === "onboarding") {
    return redirectTo(dashboardForRole(role));
  }

  if (!canAccessRoute(policy, role)) {
    return redirectTo(dashboardForRole(role));
  }

  return response;
}
