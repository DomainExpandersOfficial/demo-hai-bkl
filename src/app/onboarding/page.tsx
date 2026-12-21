import Link from "next/link";
import { OnboardingForm } from "./OnboardingForm";
import { requireOnboardingUser } from "@/lib/auth-server";
import { safeNextPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireOnboardingUser();
  const params = await searchParams;
  const next = safeNextPath(params.next);

  if (!user.signupRole) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-[#ff5975]/30 bg-[#ff5975]/10 p-6 space-y-4">
          <h1 className="font-display uppercase text-3xl">Role missing</h1>
          <p className="text-sm text-[#ffc2cd]">
            This account does not have a valid client or creator role. Sign out and register again with a role selected.
          </p>
          <div className="flex flex-wrap gap-3">
            <form action="/auth/sign-out" method="POST">
              <button type="submit" className="wc-btn-primary py-3 px-5">
                Sign out
              </button>
            </form>
            <Link href="/auth?mode=signup" className="wc-btn-outlined py-3 px-5">
              Sign up
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <OnboardingForm
      next={next}
      role={user.signupRole}
      email={user.email}
      defaultName={user.fullName && user.fullName !== "there" ? user.fullName : ""}
    />
  );
}
