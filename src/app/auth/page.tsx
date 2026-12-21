import { redirect } from "next/navigation";
import { AuthForm } from "./AuthForm";
import { dashboardForRole, safeNextForRole, safeNextPath, withNext } from "@/lib/auth";
import { getCurrentUserProfile } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  const user = await getCurrentUserProfile();
  if (user && user.emailVerified) {
    if (!user.role) redirect(withNext("/onboarding", next));
    redirect(safeNextForRole(next, user.role) || dashboardForRole(user.role));
  }

  const notice =
    params.session === "expired"
      ? "Your session expired. Please sign in again."
      : params.verify === "1"
        ? "Please verify your email before opening your workspace."
        : params.reset === "1"
          ? "Your password has been updated. You can sign in now."
          : undefined;
  const message = typeof params.message === "string" ? params.message : undefined;

  const initialMode =
    params.mode === "signup"
      ? "signup"
      : params.mode === "forgot"
        ? "forgot"
        : "login";

  return <AuthForm initialMode={initialMode} initialNext={next} notice={notice} message={message} />;
}
