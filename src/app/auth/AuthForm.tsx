"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Briefcase, Camera, CheckCircle2, Mail } from "lucide-react";
import {
  requestPasswordResetAction as submitForgotPassword,
  signInAction as submitSignIn,
  signUpAction as submitSignUp,
  updatePasswordAction as submitResetPassword,
  type AuthActionState,
} from "./actions";

type AuthMode = "login" | "signup" | "forgot" | "reset";

const INITIAL_STATE: AuthActionState = { ok: false, message: "" };

const INPUT_CLASS =
  "w-full px-4 py-3 rounded-xl bg-[#161616] border border-[#262626] text-sm text-white placeholder:text-[#666666] focus:outline-none focus:border-white/60 transition";

export function AuthForm({
  initialMode = "login",
  initialNext = "",
  notice,
  message,
}: {
  initialMode?: AuthMode;
  initialNext?: string;
  notice?: string;
  message?: string;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [role, setRole] = useState<"client" | "creator">("client");

  const [signUpState, signUpAction] = useActionState(submitSignUp, INITIAL_STATE);
  const [signInState, signInAction] = useActionState(submitSignIn, INITIAL_STATE);
  const [forgotState, forgotAction] = useActionState(submitForgotPassword, INITIAL_STATE);
  const [resetState, resetAction] = useActionState(submitResetPassword, INITIAL_STATE);

  const activeState =
    mode === "signup"
      ? signUpState
      : mode === "login"
        ? signInState
        : mode === "forgot"
          ? forgotState
          : resetState;

  useEffect(() => {
    if (activeState.ok && activeState.next) {
      // Full navigation guarantees the browser re-reads the refreshed auth cookies.
      window.location.assign(activeState.next);
    }
  }, [activeState]);

  const title =
    mode === "signup"
      ? "Create your account"
      : mode === "forgot"
        ? "Reset your password"
        : mode === "reset"
          ? "Choose a new password"
          : "Welcome back";

  const subtitle =
    mode === "signup"
      ? "Join WellCraft as a client or creator."
      : mode === "forgot"
        ? "We will email you a secure reset link."
        : mode === "reset"
          ? "Use at least 6 characters."
          : "Sign in to continue to your workspace.";

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[min(640px,120vw)] h-[min(640px,120vw)] rounded-full bg-[#1b1340] blur-[120px] sm:blur-[160px] opacity-70"
      />

      <div className="max-w-md w-full mx-auto space-y-8 relative z-10">
        <div className="text-center space-y-4">
          <Link
            href="/"
            className="inline-block text-white text-3xl font-black tracking-[-0.05em] leading-none"
          >
            wellcraft<span className="text-[#a974ff]">.</span>
          </Link>
          <div>
            <h1 className="font-display uppercase text-4xl sm:text-5xl leading-none text-white">
              {title}
            </h1>
            <p className="mt-3 text-sm text-[#999999]">{subtitle}</p>
          </div>
        </div>

        {notice && (
          <div className="rounded-xl border border-[#a974ff]/30 bg-[#1b1340]/50 p-4 text-sm text-[#e5d9ff]">
            {notice}
          </div>
        )}

        {message && (
          <div role="alert" className="rounded-xl border border-[#ff5975]/30 bg-[#ff5975]/10 p-4 text-sm text-[#ffc2cd]">
            {message}
          </div>
        )}

        {(mode === "login" || mode === "signup") && (
          <div className="flex rounded-full border border-[#262626] bg-[#0f0f0f] p-1">
            {(["login", "signup"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                className={`flex-1 rounded-full px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                  mode === item ? "bg-white text-black" : "text-[#999999] hover:text-white"
                }`}
              >
                {item === "login" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>
        )}

        <div className="bg-[#0f0f0f] p-5 sm:p-8 rounded-2xl border border-[#262626] space-y-6">
          {mode === "signup" && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#808080] mb-3">
                How will you use WellCraft?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("client")}
                  aria-pressed={role === "client"}
                  className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                    role === "client"
                      ? "border-[#a974ff] bg-[#1b1340]"
                      : "border-[#262626] bg-[#161616] hover:border-[#4d4d4d]"
                  }`}
                >
                  <Briefcase
                    className={`w-5 h-5 mb-2.5 ${role === "client" ? "text-[#a974ff]" : "text-[#808080]"}`}
                  />
                  <p className="text-sm font-bold text-white">I&apos;m a Client</p>
                  <p className="text-xs text-[#999999] mt-0.5">Book shoots &amp; edits</p>
                </button>
                <button
                  type="button"
                  onClick={() => setRole("creator")}
                  aria-pressed={role === "creator"}
                  className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                    role === "creator"
                      ? "border-[#a974ff] bg-[#1b1340]"
                      : "border-[#262626] bg-[#161616] hover:border-[#4d4d4d]"
                  }`}
                >
                  <Camera
                    className={`w-5 h-5 mb-2.5 ${role === "creator" ? "text-[#a974ff]" : "text-[#808080]"}`}
                  />
                  <p className="text-sm font-bold text-white">I&apos;m a Creator</p>
                  <p className="text-xs text-[#999999] mt-0.5">Shoot, edit &amp; earn</p>
                </button>
              </div>
            </div>
          )}

          {activeState.message && (
            <div
              role={activeState.ok ? "status" : "alert"}
              className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs leading-relaxed ${
                activeState.ok
                  ? "border-[#30f1c7]/30 bg-[#30f1c7]/10 text-[#baffed]"
                  : "border-[#ff5975]/30 bg-[#ff5975]/10 text-[#ffc2cd]"
              }`}
            >
              {activeState.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <Mail className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{activeState.message}</span>
            </div>
          )}

          {mode === "signup" && (
            <form action={signUpAction} className="space-y-4">
              <input type="hidden" name="role" value={role} />
              <input type="hidden" name="next" value={initialNext} />
              <div>
                <label htmlFor="signup-name" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  Full name
                </label>
                <input
                  id="signup-name"
                  name="fullName"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Your name"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="signup-email" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  Email address
                </label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@studio.com"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="signup-password" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  Password
                </label>
                <input
                  id="signup-password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="signup-confirm" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  Confirm password
                </label>
                <input
                  id="signup-confirm"
                  name="confirmPassword"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  className={INPUT_CLASS}
                />
              </div>
              <button type="submit" className="wc-btn-primary w-full py-3.5 mt-2">
                Create account
              </button>
            </form>
          )}

          {mode === "login" && (
            <form action={signInAction} className="space-y-4">
              <input type="hidden" name="next" value={initialNext} />
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  Email address
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@studio.com"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  Password
                </label>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={INPUT_CLASS}
                />
              </div>
              <button type="button" onClick={() => setMode("forgot")} className="text-xs text-[#a974ff] hover:text-white transition">
                Forgot password?
              </button>
              <button type="submit" className="wc-btn-primary w-full py-3.5 mt-2">
                Sign in
              </button>
            </form>
          )}

          {mode === "forgot" && (
            <form action={forgotAction} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  Email address
                </label>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@studio.com"
                  className={INPUT_CLASS}
                />
              </div>
              <button type="submit" className="wc-btn-primary w-full py-3.5">
                Send reset link
              </button>
              <button type="button" onClick={() => setMode("login")} className="w-full text-xs text-[#999999] hover:text-white transition">
                Back to sign in
              </button>
            </form>
          )}

          {mode === "reset" && (
            <form action={resetAction} className="space-y-4">
              <div>
                <label htmlFor="reset-password" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  New password
                </label>
                <input
                  id="reset-password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="reset-confirm" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                  Confirm new password
                </label>
                <input
                  id="reset-confirm"
                  name="confirmPassword"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className={INPUT_CLASS}
                />
              </div>
              <button type="submit" className="wc-btn-primary w-full py-3.5">
                Update password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
