"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { completeProfileAction as submitProfile, type AuthActionState } from "@/app/auth/actions";
import type { UserRole } from "@/lib/auth";

const INITIAL_STATE: AuthActionState = { ok: false, message: "" };

export function OnboardingForm({
  next,
  role,
  email,
  defaultName = "",
}: {
  next: string;
  role: UserRole;
  email?: string;
  defaultName?: string;
}) {
  const [state, action, pending] = useActionState(submitProfile, INITIAL_STATE);

  useEffect(() => {
    if (state.ok && state.next) {
      window.location.assign(state.next);
    }
  }, [state]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-center py-12 px-4 sm:px-6 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[min(640px,120vw)] h-[min(640px,120vw)] rounded-full bg-[#1b1340] blur-[120px] opacity-70"
      />
      <div className="mx-auto w-full max-w-md space-y-6 relative z-10">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-block text-3xl font-black tracking-[-0.05em]">
            wellcraft<span className="text-[#a974ff]">.</span>
          </Link>
          <h1 className="font-display uppercase text-4xl sm:text-5xl leading-none">Complete your profile</h1>
          <p className="text-sm text-[#999999]">
            One last step before we open your workspace{email ? ` for ${email}` : ""}.
          </p>
        </div>

        <form
          action={action}
          className="bg-[#0f0f0f] border border-[#262626] rounded-2xl p-5 sm:p-7 space-y-4"
        >
          <input type="hidden" name="next" value={next} />
          <div className="rounded-xl border border-[#262626] bg-[#161616] px-4 py-3 text-xs text-[#999999]">
            Account type: <span className="font-semibold text-white">{role === "creator" ? "Creator" : "Client"}</span>
            <span className="block mt-1 text-[#666666]">Set at signup and locked in your profile.</span>
          </div>
          <div>
            <label htmlFor="onboarding-name" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
              Full name
            </label>
            <input
              id="onboarding-name"
              name="fullName"
              required
              minLength={2}
              maxLength={80}
              defaultValue={defaultName}
              autoComplete="name"
              placeholder="Your name"
              className="w-full px-4 py-3 rounded-xl bg-[#161616] border border-[#262626] text-sm text-white placeholder:text-[#666666] focus:outline-none focus:border-white/60"
            />
          </div>
          {state.message && (
            <p role={state.ok ? "status" : "alert"} className="text-xs text-[#ffc2cd]">
              {state.message}
            </p>
          )}
          <button type="submit" disabled={pending} className="wc-btn-primary w-full py-3.5 disabled:opacity-60">
            {pending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving profile...
              </>
            ) : (
              "Continue"
            )}
          </button>
        </form>

        <form action="/auth/sign-out" method="POST" className="text-center">
          <button type="submit" className="text-xs text-[#7a7a7a] hover:text-white transition cursor-pointer">
            Use a different account (Sign out)
          </button>
        </form>
      </div>
    </div>
  );
}
