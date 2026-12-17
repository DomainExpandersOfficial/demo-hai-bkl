"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Camera } from "lucide-react";
import { useWallet } from "@/components/WalletContext";

export default function AuthPage() {
  const [role, setRole] = useState<"client" | "freelancer">("client");
  const { login } = useWallet();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    login(role);
    router.push(role === "client" ? "/dashboard/client" : "/dashboard/freelancer");
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[640px] h-[640px] rounded-full bg-[#1b1340] blur-[160px] opacity-80"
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
            <h1 className="font-display uppercase text-5xl sm:text-6xl leading-none text-white">
              Welcome Back
            </h1>
            <p className="mt-3 text-sm text-[#999999]">
              Sign in to unlock your CraftCoins wallet &amp; workspace
            </p>
          </div>
        </div>

        <div className="bg-[#0f0f0f] p-7 sm:p-8 rounded-2xl border border-[#262626] space-y-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#808080] mb-3">
              How will you use WellCraft?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("client")}
                className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                  role === "client"
                    ? "border-[#a974ff] bg-[#1b1340]"
                    : "border-[#262626] bg-[#161616] hover:border-[#4d4d4d]"
                }`}
              >
                <Briefcase
                  className={`w-5 h-5 mb-2.5 ${
                    role === "client" ? "text-[#a974ff]" : "text-[#808080]"
                  }`}
                />
                <p className="text-sm font-bold text-white">I&apos;m a Client</p>
                <p className="text-xs text-[#999999] mt-0.5">Book shoots &amp; edits</p>
              </button>

              <button
                type="button"
                onClick={() => setRole("freelancer")}
                className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                  role === "freelancer"
                    ? "border-[#a974ff] bg-[#1b1340]"
                    : "border-[#262626] bg-[#161616] hover:border-[#4d4d4d]"
                }`}
              >
                <Camera
                  className={`w-5 h-5 mb-2.5 ${
                    role === "freelancer" ? "text-[#a974ff]" : "text-[#808080]"
                  }`}
                />
                <p className="text-sm font-bold text-white">I&apos;m a Creator</p>
                <p className="text-xs text-[#999999] mt-0.5">Shoot, edit &amp; earn</p>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                placeholder="you@studio.com"
                className="w-full px-4 py-3 rounded-xl bg-[#161616] border border-[#262626] text-sm text-white placeholder:text-[#666666] focus:outline-none focus:border-white/60 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#b3b3b3] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-[#161616] border border-[#262626] text-sm text-white placeholder:text-[#666666] focus:outline-none focus:border-white/60 transition"
              />
            </div>

            <button type="submit" className="wc-btn-primary w-full py-3.5 mt-2">
              Continue as {role === "client" ? "Client" : "Creator"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
