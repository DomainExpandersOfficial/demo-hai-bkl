import { AuthForm } from "./AuthForm";
import { safeNextPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const notice =
    params.session === "expired"
      ? "Your session expired. Please sign in again."
      : params.verify === "1"
        ? "Please verify your email before opening your workspace."
        : params.reset === "1"
          ? "Your password has been updated. You can sign in now."
          : undefined;
  const message = typeof params.message === "string" ? params.message : undefined;

  return <AuthForm initialMode="login" initialNext={next} notice={notice} message={message} />;
}
