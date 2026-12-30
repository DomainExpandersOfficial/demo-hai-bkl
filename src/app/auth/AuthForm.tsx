"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Camera,
  CheckCircle2,
  Loader2,
  MailCheck,
  ShieldCheck,
  Sparkles,
  MessageSquare,
} from "lucide-react";

type AuthMode = "login" | "signup";

const INPUT_CLASS =
  "w-full px-4 py-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 transition";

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
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(message ?? "");
  const [info, setInfo] = useState(notice ?? "");
  const [cooldown, setCooldown] = useState(0);
  const otpInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step === "otp") {
      otpInputRef.current?.focus();
    }
  }, [step]);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setStep("email");
    setOtpCode("");
    setError("");
    setInfo("");
  }

  async function requestOtp(isResend = false) {
    setError("");
    setInfo("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode === "signup" && fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          intent: mode,
          fullName: fullName.trim(),
          role,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
        cooldownSeconds?: number;
        retryAfter?: number;
      };

      if (!response.ok) {
        if (typeof data.retryAfter === "number" && data.retryAfter > 0) {
          setCooldown(data.retryAfter);
        }
        setError(data.error ?? "Could not send verification code.");
        return;
      }

      setEmail(cleanEmail);
      setStep("otp");
      setOtpCode("");
      setCooldown(data.cooldownSeconds ?? 60);
      setInfo(isResend ? "A new 6-digit code was sent to your email." : data.message ?? `Code sent to ${cleanEmail}.`);
    } catch {
      setError("Network error while sending code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setInfo("");

    const cleanCode = otpCode.replace(/\D/g, "").slice(0, 6);
    if (cleanCode.length !== 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: cleanCode,
          next: initialNext,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        bridgeToken?: string;
        next?: string;
      };

      if (!response.ok || !data.bridgeToken) {
        setError(data.error ?? "Could not verify code.");
        return;
      }

      // Establish Auth.js JWT session cookie (signed with AUTH_SECRET).
      const authResult = await signIn("email-otp", {
        bridgeToken: data.bridgeToken,
        redirect: false,
      });

      if (authResult?.error) {
        setError("Session setup failed. Please request a new code and try again.");
        return;
      }

      window.location.assign(data.next || "/");
    } catch {
      setError("Network error while verifying code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] grid lg:grid-cols-12">
      {/* Left editorial panel */}
      <aside className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-12 border-r border-[#1f1f1f] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[var(--accent)]/15 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-[#30f1c7]/10 blur-[110px]"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--subtle)] hover:text-[var(--fg)] transition">
            <ArrowLeft className="w-4 h-4" />
            Back to WellCraft
          </Link>
        </div>

        <div className="relative z-10 space-y-6">
          <p className="wc-eyebrow">Passwordless Email OTP</p>
          <h1 className="font-display uppercase text-6xl leading-[0.98] tracking-[-0.01em]">
            Sign in with a
            <span className="block text-[var(--accent)]">6-digit code</span>
          </h1>
          <p className="text-sm text-[#a6a6a6] leading-relaxed max-w-sm">
            No passwords to remember or leak. Every login and signup is verified with a one-time code sent straight to your inbox.
          </p>

          <ul className="space-y-3 pt-2 text-sm text-[#d4d4d4]">
            <li className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-[#30f1c7] shrink-0" />
              One-time 6-digit codes, auto-expired in 10 min
            </li>
            <li className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
              Encrypted JWT sessions powered by Auth.js
            </li>
            <li className="flex items-center gap-3">
              <MessageSquare className="w-4 h-4 text-[#30f1c7] shrink-0" />
              Direct messaging, bookings &amp; verified reviews
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-[#666666]">
          © {new Date().getFullYear()} WellCraft
        </p>
      </aside>

      {/* Right auth card */}
      <main className="lg:col-span-7 flex flex-col justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md mx-auto space-y-6">
          <div className="lg:hidden">
            <Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--subtle)] hover:text-[var(--fg)] transition">
              <ArrowLeft className="w-4 h-4" />
              Back to WellCraft
            </Link>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black tracking-[-0.02em] text-[var(--fg)]">
              {step === "otp"
                ? "Enter your 6-digit code"
                : mode === "signup"
                  ? "Create your account"
                  : "Welcome back"}
            </h2>
            <p className="text-sm text-[var(--subtle)]">
              {step === "otp"
                ? `We sent a one-time code to ${email}.`
                : mode === "signup"
                  ? "Choose your role and verify your email with a one-time code."
                  : "Enter your email to receive a one-time login code."}
            </p>
          </div>

          {step === "email" && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`py-2.5 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  mode === "login" ? "bg-[var(--accent)] text-black" : "text-[var(--subtle)] hover:text-[var(--fg)]"
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`py-2.5 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  mode === "signup" ? "bg-[var(--accent)] text-black" : "text-[var(--subtle)] hover:text-[var(--fg)]"
                }`}
              >
                Sign up
              </button>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#30f1c7]/30 bg-[#30f1c7]/10 px-4 py-3 text-sm text-[#b8fcec]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#30f1c7]" />
              <span>{info}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#ff5975]/30 bg-[#ff5975]/10 px-4 py-3 text-sm text-[#ffc2cd]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff5975]" />
              <span>{error}</span>
            </div>
          )}

          {step === "email" ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void requestOtp(false);
              }}
              className="space-y-4"
            >
              {mode === "signup" && (
                <>
                  <div className="space-y-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8a8a8a]">
                      I am joining as
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setRole("client")}
                        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm transition cursor-pointer ${
                          role === "client"
                            ? "border-[#a974ff] bg-[var(--accent)]/15 text-[var(--fg)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--subtle)] hover:border-[#404040]"
                        }`}
                      >
                        <Briefcase className="w-4 h-4 shrink-0" />
                        <span>
                          <span className="block font-semibold">Client</span>
                          <span className="block text-[11px] opacity-75">Hire talent</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole("creator")}
                        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm transition cursor-pointer ${
                          role === "creator"
                            ? "border-[#a974ff] bg-[var(--accent)]/15 text-[var(--fg)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--subtle)] hover:border-[#404040]"
                        }`}
                      >
                        <Camera className="w-4 h-4 shrink-0" />
                        <span>
                          <span className="block font-semibold">Creator</span>
                          <span className="block text-[11px] opacity-75">Offer services</span>
                        </span>
                      </button>
                    </div>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[var(--muted)]">Full name</span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      required
                      minLength={2}
                      maxLength={80}
                      autoComplete="name"
                      placeholder="Your full name"
                      className={INPUT_CLASS}
                    />
                  </label>
                </>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[var(--muted)]">Email address</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                className="wc-btn-primary w-full py-3.5 inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending code...
                  </>
                ) : (
                  <>
                    <MailCheck className="w-4 h-4" />
                    Send 6-digit code
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[var(--muted)]">Verification code</span>
                <input
                  ref={otpInputRef}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otpCode}
                  onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  required
                  className={`${INPUT_CLASS} text-center text-2xl font-extrabold tracking-[0.45em] tabular-nums`}
                />
              </label>

              <button
                type="submit"
                disabled={busy || otpCode.length !== 6}
                className="wc-btn-primary w-full py-3.5 inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify & continue"
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setOtpCode("");
                    setError("");
                    setInfo("");
                  }}
                  className="text-[var(--subtle)] hover:text-[var(--fg)] transition cursor-pointer"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={busy || cooldown > 0}
                  onClick={() => void requestOtp(true)}
                  className="text-[var(--accent)] hover:text-[#c7a6ff] disabled:text-[#666666] transition cursor-pointer"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
