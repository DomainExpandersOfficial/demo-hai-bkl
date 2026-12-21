"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  ShieldCheck,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import {
  checkVerificationStatusAction,
  requestPasswordResetAction as submitForgotPassword,
  resendVerificationAction as submitResendVerification,
  signInAction as submitSignIn,
  signUpAction as submitSignUp,
  updatePasswordAction as submitResetPassword,
  type AuthActionState,
} from "./actions";

type AuthMode = "login" | "signup" | "forgot" | "reset";

const INITIAL_STATE: AuthActionState = { ok: false, message: "" };

const INPUT_CLASS =
  "w-full px-4 py-3 rounded-xl bg-[#111111] border border-[#2a2a2a] text-sm text-white placeholder:text-[#5c5c5c] focus:outline-none focus:border-[#a974ff] focus:ring-2 focus:ring-[#a974ff]/20 transition";

function PasswordInput({
  id,
  name,
  value,
  onChange,
  autoComplete,
  placeholder,
  minLength,
  required = true,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
  minLength?: number;
  required?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`${INPUT_CLASS} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#737373] hover:text-white transition cursor-pointer focus-visible:outline-none focus-visible:text-[#a974ff]"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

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
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [autoVerified, setAutoVerified] = useState(false);
  const [backToLoginClicked, setBackToLoginClicked] = useState(false);

  const [signUpState, signUpAction, signUpPending] = useActionState(submitSignUp, INITIAL_STATE);
  const [signInState, signInAction, signInPending] = useActionState(submitSignIn, INITIAL_STATE);
  const [forgotState, forgotAction, forgotPending] = useActionState(submitForgotPassword, INITIAL_STATE);
  const [resetState, resetAction, resetPending] = useActionState(submitResetPassword, INITIAL_STATE);
  const [resendState, resendAction, resendPending] = useActionState(submitResendVerification, INITIAL_STATE);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (resendState.ok && resendState.message) {
      setCooldown(60);
    }
  }, [resendState]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const pending = signUpPending || signInPending || forgotPending || resetPending || resendPending;

  const activeState =
    mode === "signup"
      ? signUpState
      : mode === "login"
        ? signInState
        : mode === "forgot"
          ? forgotState
          : resetState;

  const showStateMessage = Boolean(activeState.message);

  useEffect(() => {
    if (activeState.ok && activeState.next) {
      // Full navigation ensures cookies written by the server action are sent immediately.
      window.location.assign(activeState.next);
    }
  }, [activeState]);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    setAutoVerified(false);
    setBackToLoginClicked(true);
  }

  const passwordsMismatch =
    (mode === "signup" || mode === "reset") &&
    confirmPassword.length > 0 &&
    password !== confirmPassword;

  const showVerificationScreen =
    (mode === "signup" && signUpState.ok && signUpState.verification && !backToLoginClicked) ||
    (mode === "login" && Boolean(signInState.needsVerification) && !backToLoginClicked);

  useEffect(() => {
    if (!showVerificationScreen || autoVerified) return;

    let cancelled = false;
    let inFlight = false;
    let passwordCheckStopped = false;
    // Pace cross-device password sign-in checks to stay under Supabase Auth rate limits.
    let lastPasswordCheckAt = Date.now();
    const PASSWORD_CHECK_INTERVAL_MS = 12_000;

    const checkOnce = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        // Fast path: check shared browser cookie via /api/auth/me (zero password sent).
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        const meData = (await meRes.json().catch(() => null)) as {
          user?: { email?: string; role?: "client" | "creator" | null; emailVerified?: boolean } | null;
        } | null;

        const meUser = meData?.user;
        const emailMatches =
          !email || !meUser?.email || meUser.email.toLowerCase() === email.trim().toLowerCase();

        if (meUser?.emailVerified && emailMatches) {
          const result = await checkVerificationStatusAction(email, "", initialNext);
          if (!cancelled && result.verified && result.next) {
            setAutoVerified(true);
            window.location.assign(result.next);
            return;
          }
        }

        // Cross-device path: user verified on phone/other browser; auto sign-in with in-memory credentials.
        const now = Date.now();
        if (
          !passwordCheckStopped &&
          email &&
          password &&
          now - lastPasswordCheckAt >= PASSWORD_CHECK_INTERVAL_MS
        ) {
          lastPasswordCheckAt = now;
          const result = await checkVerificationStatusAction(email, password, initialNext);
          if (result.rateLimited) {
            passwordCheckStopped = true;
          } else if (!cancelled && result.verified && result.next) {
            setAutoVerified(true);
            window.location.assign(result.next);
          }
        }
      } catch {
        // Keep waiting silently; transient network blips shouldn't break the screen.
      } finally {
        inFlight = false;
      }
    };

    // Instant re-check when user switches back to this tab or regains focus.
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") void checkOnce();
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    // Cross-tab instant broadcast (same browser).
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("wellcraft-auth");
      channel.onmessage = () => void checkOnce();
    }

    // Background polling fallback (works even if verified on another device).
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void checkOnce();
    }, 3000);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      channel?.close();
      window.clearInterval(timer);
    };
  }, [showVerificationScreen, autoVerified, email, password, initialNext]);

  const title =
    mode === "signup"
      ? "Create account"
      : mode === "forgot"
        ? "Reset password"
        : mode === "reset"
          ? "Set new password"
          : "Welcome back";

  const subtitle =
    mode === "signup"
      ? "Join WellCraft to book vetted creators or publish your studio."
      : mode === "forgot"
        ? "Enter your account email and we will send a secure reset link."
        : mode === "reset"
          ? "Choose a strong password with at least 6 characters."
          : "Sign in to access your bookings, leads, and messages.";

  return (
    <div className="min-h-screen bg-black text-white grid lg:grid-cols-12">
      {/* Editorial Visual Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 relative overflow-hidden border-r border-[#1f1f1f] flex-col justify-between p-10 xl:p-12">
        <img
          src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fm=webp&fit=crop&w=1400&q=85"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/55 to-black/95"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#a974ff]/20 blur-[120px]"
        />

        <div className="relative z-10">
          <Link
            href="/"
            className="inline-block text-white text-3xl font-black tracking-[-0.05em] leading-none hover:opacity-85 transition-opacity"
          >
            wellcraft<span className="text-[#a974ff]">.</span>
          </Link>
        </div>

        <div className="relative z-10 space-y-8 max-w-md">
          <div className="space-y-4">
            <p className="wc-eyebrow text-[#a974ff]">Creative production network</p>
            <h2 className="font-display uppercase text-5xl xl:text-6xl leading-[0.98] tracking-[-0.01em] text-white">
              Built for crews who deliver
            </h2>
            <p className="text-sm text-[#c4c4c4] leading-relaxed">
              Manage real bookings, direct client chats, and verified portfolios from one focused studio workspace.
            </p>
          </div>

          <ul className="space-y-3.5 text-sm text-[#d4d4d4]">
            <li className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full border border-white/15 bg-black/50 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#30f1c7]" />
              </span>
              Verified accounts with strict role-based security
            </li>
            <li className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full border border-white/15 bg-black/50 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-[#a974ff]" />
              </span>
              Direct project threads linked to every booking
            </li>
            <li className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full border border-white/15 bg-black/50 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#30c2f2]" />
              </span>
              Real showcase media and transparent status tracking
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/45">
          © {new Date().getFullYear()} WellCraft Production Network
        </p>
      </aside>

      {/* Form Panel */}
      <main className="lg:col-span-7 flex flex-col justify-between px-5 sm:px-8 lg:px-14 py-8 sm:py-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="lg:hidden pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[min(560px,120vw)] h-[min(560px,120vw)] rounded-full bg-[#1b1340] blur-[120px] opacity-65"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#9a9a9a] hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to WellCraft
          </Link>
          <Link
            href="/"
            className="lg:hidden text-white text-xl font-black tracking-[-0.05em] leading-none"
          >
            wellcraft<span className="text-[#a974ff]">.</span>
          </Link>
        </div>

        <div className="relative z-10 w-full max-w-[440px] mx-auto py-10 sm:py-12 space-y-6">
          {showVerificationScreen ? (
            <div className="rounded-2xl border border-[#262626] bg-[#0b0b0b] p-7 sm:p-9 text-center space-y-5">
              <div className="mx-auto w-14 h-14 rounded-2xl border border-[#30f1c7]/30 bg-[#30f1c7]/10 flex items-center justify-center">
                {autoVerified ? (
                  <CheckCircle2 className="w-7 h-7 text-[#30f1c7]" />
                ) : (
                  <MailCheck className="w-7 h-7 text-[#30f1c7]" />
                )}
              </div>
              <div className="space-y-2">
                <h1 className="font-display uppercase text-4xl leading-none text-white">
                  {autoVerified ? "Verified!" : "Check your inbox"}
                </h1>
                <p className="text-sm text-[#a6a6a6] leading-relaxed">
                  {autoVerified ? (
                    "Signing you in automatically..."
                  ) : (
                    <>
                      We sent a verification link to{" "}
                      <span className="font-semibold text-white">{email || "your email"}</span>.
                      Open that link — this tab will sign you in automatically without refreshing.
                    </>
                  )}
                </p>
              </div>
              {!autoVerified && (
                <div className="inline-flex items-center justify-center gap-2 rounded-full border border-[#262626] bg-[#111111] px-3.5 py-1.5 text-[11px] text-[#9a9a9a]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#30f1c7]" />
                  Waiting for email verification...
                </div>
              )}
              <p className="text-xs text-[#6e6e6e]">
                Didn&apos;t see it? Check spam or promotions, or resend the link below.
              </p>
              {resendState.message && (
                <p
                  role={resendState.ok ? "status" : "alert"}
                  className={`text-xs rounded-xl border px-3 py-2 ${
                    resendState.ok
                      ? "border-[#30f1c7]/30 bg-[#30f1c7]/10 text-[#baffed]"
                      : "border-[#ff5975]/30 bg-[#ff5975]/10 text-[#ffc2cd]"
                  }`}
                >
                  {resendState.message}
                </p>
              )}
              <div className="space-y-2.5">
                <form action={resendAction}>
                  <input type="hidden" name="email" value={email} />
                  <input type="hidden" name="next" value={initialNext} />
                  <button
                    type="submit"
                    disabled={resendPending || cooldown > 0 || !email}
                    className="wc-btn-outlined w-full py-3 disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    {resendPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending...
                      </>
                    ) : cooldown > 0 ? (
                      `Resend available in ${cooldown}s`
                    ) : (
                      "Resend verification email"
                    )}
                  </button>
                </form>
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="wc-btn-primary w-full py-3.5"
                >
                  Back to sign in
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h1 className="font-display uppercase text-4xl sm:text-5xl leading-[0.98] text-white">
                  {title}
                </h1>
                <p className="text-sm text-[#999999] leading-relaxed">{subtitle}</p>
              </div>

              {notice && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#a974ff]/30 bg-[#1b1340]/50 p-3.5 text-xs leading-relaxed text-[#e5d9ff]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#a974ff]" />
                  <span>{notice}</span>
                </div>
              )}

              {message && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#ff5975]/30 bg-[#ff5975]/10 p-3.5 text-xs leading-relaxed text-[#ffc2cd]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff5975]" />
                  <span>{message}</span>
                </div>
              )}

              {(mode === "login" || mode === "signup") && (
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="grid grid-cols-2 rounded-full border border-[#262626] bg-[#0b0b0b] p-1"
                >
                  {(["login", "signup"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="tab"
                      aria-selected={mode === item}
                      disabled={pending}
                      onClick={() => switchMode(item)}
                      className={`rounded-full px-4 py-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-60 ${
                        mode === item
                          ? "bg-white text-black shadow-sm"
                          : "text-[#8c8c8c] hover:text-white"
                      }`}
                    >
                      {item === "login" ? "Sign in" : "Sign up"}
                    </button>
                  ))}
                </div>
              )}

              <div className="rounded-2xl border border-[#222222] bg-[#0a0a0a] p-5 sm:p-7 space-y-5">
                {showStateMessage && (
                  <div
                    role={activeState.ok ? "status" : "alert"}
                    className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
                      activeState.ok
                        ? "border-[#30f1c7]/30 bg-[#30f1c7]/10 text-[#baffed]"
                        : "border-[#ff5975]/30 bg-[#ff5975]/10 text-[#ffc2cd]"
                    }`}
                  >
                    {activeState.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#30f1c7]" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff5975]" />
                    )}
                    <span className="flex-1">{activeState.message}</span>
                  </div>
                )}

                {mode === "signup" && (
                  <form action={signUpAction} onSubmit={() => setBackToLoginClicked(false)} className="space-y-4">
                    <input type="hidden" name="role" value={role} />
                    <input type="hidden" name="next" value={initialNext} />

                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#808080] mb-2.5">
                        I&apos;m joining as
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setRole("client")}
                          aria-pressed={role === "client"}
                          className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                            role === "client"
                              ? "border-[#a974ff] bg-[#1b1340]/80"
                              : "border-[#262626] bg-[#111111] hover:border-[#444444]"
                          }`}
                        >
                          <Briefcase
                            className={`w-4 h-4 mb-2 ${role === "client" ? "text-[#a974ff]" : "text-[#737373]"}`}
                          />
                          <p className="text-sm font-bold text-white">Client</p>
                          <p className="text-[11px] text-[#8c8c8c] mt-0.5">Book shoots &amp; edits</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRole("creator")}
                          aria-pressed={role === "creator"}
                          className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                            role === "creator"
                              ? "border-[#a974ff] bg-[#1b1340]/80"
                              : "border-[#262626] bg-[#111111] hover:border-[#444444]"
                          }`}
                        >
                          <Camera
                            className={`w-4 h-4 mb-2 ${role === "creator" ? "text-[#a974ff]" : "text-[#737373]"}`}
                          />
                          <p className="text-sm font-bold text-white">Creator</p>
                          <p className="text-[11px] text-[#8c8c8c] mt-0.5">Showcase &amp; take leads</p>
                        </button>
                      </div>
                    </div>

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
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder="Your full name"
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
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@studio.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="signup-password" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                        Password
                      </label>
                      <PasswordInput
                        id="signup-password"
                        name="password"
                        value={password}
                        onChange={setPassword}
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="At least 6 characters"
                      />
                    </div>
                    <div>
                      <label htmlFor="signup-confirm" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                        Confirm password
                      </label>
                      <PasswordInput
                        id="signup-confirm"
                        name="confirmPassword"
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="Repeat password"
                      />
                      {passwordsMismatch && (
                        <p className="mt-1.5 text-[11px] text-[#ff9db0]">Passwords do not match.</p>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={signUpPending || passwordsMismatch}
                      className="wc-btn-primary w-full py-3.5 mt-1 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      {signUpPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        "Create account"
                      )}
                    </button>
                  </form>
                )}

                {mode === "login" && (
                  <div className="space-y-4">
                  <form action={signInAction} onSubmit={() => setBackToLoginClicked(false)} className="space-y-4">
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
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@studio.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="login-password" className="block text-xs font-medium text-[#b3b3b3]">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => switchMode("forgot")}
                          className="text-xs font-medium text-[#a974ff] hover:text-white transition cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <PasswordInput
                        id="login-password"
                        name="password"
                        value={password}
                        onChange={setPassword}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={signInPending}
                      className="wc-btn-primary w-full py-3.5 mt-1 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      {signInPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Signing in...
                        </>
                      ) : (
                        "Sign in"
                      )}
                    </button>
                  </form>
                  {signInState.needsVerification && (
                    <form action={resendAction} className="pt-2 border-t border-[#1f1f1f] space-y-2">
                      <input type="hidden" name="email" value={email} />
                      <input type="hidden" name="next" value={initialNext} />
                      {resendState.message && (
                        <p
                          role={resendState.ok ? "status" : "alert"}
                          className={`text-xs ${resendState.ok ? "text-[#baffed]" : "text-[#ffc2cd]"}`}
                        >
                          {resendState.message}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={resendPending || cooldown > 0 || !email}
                        className="w-full text-xs font-semibold text-[#a974ff] hover:text-white transition cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                      >
                        {resendPending
                          ? "Sending verification link..."
                          : cooldown > 0
                            ? `Resend available in ${cooldown}s`
                            : "Resend verification email"}
                      </button>
                    </form>
                  )}
                  </div>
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
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@studio.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={forgotPending}
                      className="wc-btn-primary w-full py-3.5 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      {forgotPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Sending link...
                        </>
                      ) : (
                        "Send reset link"
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="w-full text-xs font-medium text-[#999999] hover:text-white transition cursor-pointer pt-1"
                    >
                      ← Back to sign in
                    </button>
                  </form>
                )}

                {mode === "reset" && (
                  <form action={resetAction} className="space-y-4">
                    <div>
                      <label htmlFor="reset-password" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                        New password
                      </label>
                      <PasswordInput
                        id="reset-password"
                        name="password"
                        value={password}
                        onChange={setPassword}
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="At least 6 characters"
                      />
                    </div>
                    <div>
                      <label htmlFor="reset-confirm" className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                        Confirm new password
                      </label>
                      <PasswordInput
                        id="reset-confirm"
                        name="confirmPassword"
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="Repeat new password"
                      />
                      {passwordsMismatch && (
                        <p className="mt-1.5 text-[11px] text-[#ff9db0]">Passwords do not match.</p>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={resetPending || passwordsMismatch}
                      className="wc-btn-primary w-full py-3.5 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      {resetPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Updating password...
                        </>
                      ) : (
                        "Update password"
                      )}
                    </button>
                  </form>
                )}
              </div>

              {(mode === "login" || mode === "signup") && (
                <p className="text-center text-xs text-[#6e6e6e]">
                  {mode === "login" ? "New to WellCraft? " : "Already have an account? "}
                  <button
                    type="button"
                    onClick={() => switchMode(mode === "login" ? "signup" : "login")}
                    className="font-semibold text-white hover:text-[#a974ff] transition cursor-pointer"
                  >
                    {mode === "login" ? "Create an account" : "Sign in"}
                  </button>
                </p>
              )}
            </>
          )}
        </div>

        <p className="relative z-10 text-[11px] text-[#555555] text-center lg:text-left">
          Protected by Supabase Auth · Encrypted session cookies
        </p>
      </main>
    </div>
  );
}
