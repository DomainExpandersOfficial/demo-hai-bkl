import { redirect } from "next/navigation";
import { AuthForm } from "../AuthForm";
import { getCurrentUserProfile } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Choose a new password",
  description: "Choose a new password for your WellCraft account.",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  // The email link lands on /auth/callback first, which exchanges the code for
  // a recovery session and then forwards here.
  if (params.reset !== "1") redirect("/auth/forgot-password");

  const user = await getCurrentUserProfile();
  if (!user) redirect("/auth/forgot-password");

  return <AuthForm initialMode="reset" />;
}
