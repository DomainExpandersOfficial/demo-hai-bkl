"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, LayoutDashboard, Loader2, LogOut, Menu, MessageSquare, UserRound, X } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { dashboardForRole } from "@/lib/auth";
import { initialsForName } from "@/lib/media";

const BRAND_CARDS = [
  {
    href: "/explore",
    title: "Production Solutions",
    desc: "Book vetted 4K shooters, reel editors, and colorists for any campaign.",
    image:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fm=webp&fit=crop&w=480&q=80",
  },
  {
    href: "/dashboard/client",
    title: "Crew Workspace",
    desc: "Manage briefs, booking statuses, active projects, and reviews in one place.",
    image:
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fm=webp&fit=crop&w=480&q=80",
  },
  {
    href: "/dashboard/freelancer",
    title: "WellCraft Select",
    desc: "Manage your creator profile, portfolio, services, and incoming leads.",
    image:
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fm=webp&fit=crop&w=480&q=80",
  },
];

export function Navbar({ transparentOnTop = false }: { transparentOnTop?: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileAccordionOpen, setMobileAccordionOpen] = useState(false);
  const [scrollOpacity, setScrollOpacity] = useState(transparentOnTop ? 0 : 1);
  const dropdownRef = useRef<HTMLLIElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const { user, isLoggedIn, loading, logout } = useAuth();

  const workspaceHref = user?.role ? dashboardForRole(user.role) : "/onboarding";
  const workspaceLabel = user?.role === "creator" ? "Creator Studio" : "Client Hub";
  const firstName = (user?.fullName || "Account").trim().split(/\s+/)[0] || "Account";

  async function handleLogout() {
    setLoggingOut(true);
    setAccountOpen(false);
    setMobileOpen(false);
    await logout();
  }

  useEffect(() => {
    if (!transparentOnTop) {
      setScrollOpacity(1);
      return;
    }
    const onScroll = () => {
      const next = Math.min(1, Math.max(0, window.scrollY / 90));
      setScrollOpacity(next);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [transparentOnTop]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setAccountOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const mq = window.matchMedia("(max-width: 1024px)");
    const onResize = () => {
      if (!mq.matches) setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    mq.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
      mq.removeEventListener("change", onResize);
    };
  }, []);

  const headerBgOpacity = dropdownOpen || mobileOpen ? 1 : scrollOpacity;

  return (
    <>
      <header
        className={`${
          transparentOnTop ? "fixed top-0 left-0 right-0" : "sticky top-0"
        } z-50 h-[68px] sm:h-[88px] w-full transition-colors`}
      >
        {/* Solid black fade backdrop matching Glimmer's scroll opacity */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-150"
          style={{
            opacity: headerBgOpacity,
            borderBottom:
              headerBgOpacity > 0.85 && !dropdownOpen
                ? "1px solid rgba(255,255,255,0.08)"
                : "1px solid transparent",
          }}
        />

        <div className="wc-container relative z-10 h-full flex items-center gap-8">
          {/* Minimal lowercase geometric brand wordmark */}
          <Link
            href="/"
            aria-label="Navigate to WellCraft homepage"
            className="text-white text-[26px] sm:text-[30px] font-black tracking-[-0.05em] leading-none shrink-0 hover:opacity-85 transition-opacity"
          >
            wellcraft<span className="text-[#a974ff]">.</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex flex-1 items-center" aria-label="Main">
            <ul className="flex items-center gap-7 text-[15px] font-medium text-white flex-1">
              <li>
                <Link
                  href="/explore"
                  className="hover:text-white/70 transition-colors focus-visible:text-white focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black"
                >
                  Explore
                </Link>
              </li>
              <li
                ref={dropdownRef}
                className="relative"
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDropdownOpen(false);
                  }
                }}
              >
                <button
                  type="button"
                  onClick={() => setDropdownOpen((v) => !v)}
                  aria-expanded={dropdownOpen}
                  aria-haspopup="true"
                  aria-controls="for-brands-menu"
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black ${
                    dropdownOpen ? "text-white bg-white/[0.06]" : "hover:text-white/70 hover:bg-white/[0.04]"
                  }`}
                >
                  For Brands
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      dropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* Full-width mega panel */}
                <div
                  id="for-brands-menu"
                  role="region"
                  aria-label="For Brands"
                  aria-hidden={!dropdownOpen}
                  className={`fixed left-0 right-0 top-[88px] bg-black/95 backdrop-blur-md border-b border-white/10 py-12 z-40 transition-all duration-200 ${
                    dropdownOpen
                      ? "opacity-100 pointer-events-auto translate-y-0"
                      : "opacity-0 pointer-events-none -translate-y-2"
                  }`}
                >
                  <div className="wc-container grid grid-cols-3 gap-8">
                    {BRAND_CARDS.map((card) => (
                      <Link
                        key={card.href}
                        href={card.href}
                        prefetch={card.href.startsWith("/dashboard/") ? false : undefined}
                        tabIndex={dropdownOpen ? 0 : -1}
                        className="group flex items-start gap-5"
                      >
                        <img
                          src={card.image}
                          alt={card.title}
                          width={160}
                          height={90}
                          className="w-40 aspect-video rounded-md object-cover shrink-0 bg-[#1a1a1a] group-hover:opacity-90 transition-opacity"
                        />
                        <div className="space-y-1.5">
                          <h3 className="text-[19px] font-bold text-white leading-tight group-hover:text-[#a974ff] transition-colors focus-visible:text-white focus-visible:ring-2 focus-visible:ring-offset-black">
                            {card.title}
                          </h3>
                          <p className="text-sm text-[#999999] leading-snug">
                            {card.desc}
                          </p>
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white pt-1">
                            Learn more
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </li>
              <li>
                <Link
                  href={isLoggedIn ? workspaceHref : "/dashboard/client"}
                  prefetch={false}
                  className="hover:text-white/70 transition-colors focus-visible:text-white focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black"
                >
                  {isLoggedIn ? workspaceLabel : "Client Hub"}
                </Link>
              </li>
              {isLoggedIn && (
                <li>
                  <Link
                    href="/messages"
                    prefetch={false}
                    className="hover:text-white/70 transition-colors focus-visible:text-white focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black"
                  >
                    Messages
                  </Link>
                </li>
              )}

              {/* Right Auth / Account actions */}
              <li className="ml-auto flex items-center gap-5">
                {loading ? (
                  <span className="h-9 w-24 rounded-full bg-white/5 animate-pulse" aria-hidden="true" />
                ) : isLoggedIn && user ? (
                  <div ref={accountRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setAccountOpen((v) => !v)}
                      aria-expanded={accountOpen}
                      aria-haspopup="menu"
                      className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] pl-1.5 pr-3 py-1.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff]"
                    >
                      <span className="w-7 h-7 rounded-full bg-[#a974ff] text-black text-[11px] font-black flex items-center justify-center shrink-0">
                        {initialsForName(user.fullName)}
                      </span>
                      <span className="text-sm font-medium text-white max-w-[120px] truncate">{firstName}</span>
                      <ChevronDown className={`w-3.5 h-3.5 text-white/60 transition-transform ${accountOpen ? "rotate-180" : ""}`} />
                    </button>

                    {accountOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#262626] bg-[#0d0d0d] shadow-2xl shadow-black/80 p-2 z-50"
                      >
                        <div className="px-3 py-2.5 border-b border-[#1f1f1f] mb-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-white truncate">{user.fullName}</p>
                            {user.role && (
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1b1340] border border-[#a974ff]/30 text-[#c7a3ff] shrink-0">
                                {user.role}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#737373] truncate mt-0.5">{user.email}</p>
                        </div>
                        <Link
                          href={workspaceHref}
                          prefetch={false}
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#d4d4d4] hover:bg-white/[0.06] hover:text-white transition"
                        >
                          <LayoutDashboard className="w-4 h-4 text-[#a974ff]" />
                          {workspaceLabel}
                        </Link>
                        {user.role === "creator" && (
                          <Link
                            href="/dashboard/freelancer/profile"
                            prefetch={false}
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#d4d4d4] hover:bg-white/[0.06] hover:text-white transition"
                          >
                            <UserRound className="w-4 h-4 text-[#30f1c7]" />
                            Studio profile
                          </Link>
                        )}
                        <Link
                          href="/messages"
                          prefetch={false}
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#d4d4d4] hover:bg-white/[0.06] hover:text-white transition"
                        >
                          <MessageSquare className="w-4 h-4 text-[#30c2f2]" />
                          Messages
                        </Link>
                        <div className="my-1 border-t border-[#1f1f1f]" />
                        <button
                          type="button"
                          role="menuitem"
                          disabled={loggingOut}
                          onClick={() => void handleLogout()}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#ff9db0] hover:bg-[#ff5975]/10 transition cursor-pointer disabled:opacity-60"
                        >
                          {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                          {loggingOut ? "Signing out..." : "Log out"}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <Link
                      href="/auth"
                      className="text-[15px] font-medium text-white hover:text-white/70 transition-colors focus-visible:text-white focus-visible:ring-2 focus-visible:ring-offset-black"
                    >
                      Login
                    </Link>
                    <Link href="/auth?mode=signup" className="wc-btn-primary">
                      Get Started
                    </Link>
                  </>
                )}
              </li>
            </ul>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close main navigation" : "Open main navigation"}
            aria-expanded={mobileOpen}
            className="lg:hidden ml-auto p-2 -mr-2 text-white hover:text-white/70 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Full-screen mobile black overlay drawer */}
      {mobileOpen && (
        <aside className="lg:hidden fixed inset-0 z-40 bg-black pt-[68px] flex flex-col justify-between overflow-y-auto">
          <nav className="px-5 py-4" aria-label="Mobile navigation">
            <ul className="divide-y divide-[#262626] border-t border-[#262626]">
              <li>
                <Link
                  href="/explore"
                  onClick={() => setMobileOpen(false)}
                  className="block py-5 text-2xl font-bold text-white"
                >
                  Explore
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setMobileAccordionOpen((v) => !v)}
                  aria-expanded={mobileAccordionOpen}
                  className="w-full py-5 flex items-center justify-between text-2xl font-bold text-white cursor-pointer"
                >
                  <span>For Brands</span>
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${
                      mobileAccordionOpen ? "rotate-180" : "-rotate-90"
                    }`}
                  />
                </button>
                {mobileAccordionOpen && (
                  <ul className="space-y-5 pb-6">
                    {BRAND_CARDS.map((card) => (
                      <li key={card.href}>
                        <Link
                          href={card.href}
                          prefetch={card.href.startsWith("/dashboard/") ? false : undefined}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-start gap-4"
                        >
                          <img
                            src={card.image}
                            alt={card.title}
                            className="w-28 aspect-video rounded-md object-cover shrink-0 bg-[#1a1a1a]"
                          />
                          <div className="space-y-1">
                            <h3 className="text-base font-bold text-white">{card.title}</h3>
                            <p className="text-xs text-[#999999] leading-snug">{card.desc}</p>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-white">
                              Learn more <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
              {isLoggedIn && user ? (
                <li>
                  <Link
                    href={workspaceHref}
                    prefetch={false}
                    onClick={() => setMobileOpen(false)}
                    className="block py-5 text-2xl font-bold text-white"
                  >
                    {workspaceLabel}
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link
                      href="/dashboard/client"
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className="block py-5 text-2xl font-bold text-white"
                    >
                      Client Hub
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dashboard/freelancer"
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className="block py-5 text-2xl font-bold text-white"
                    >
                      Crew Hub
                    </Link>
                  </li>
                </>
              )}
              {isLoggedIn && (
                <li>
                  <Link
                    href="/messages"
                    prefetch={false}
                    onClick={() => setMobileOpen(false)}
                    className="block py-5 text-2xl font-bold text-white"
                  >
                    Messages
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <div className="px-5 py-8 space-y-4">
            {isLoggedIn && user ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-2xl border border-[#262626] bg-[#0f0f0f] p-3.5">
                  <span className="w-10 h-10 rounded-full bg-[#a974ff] text-black text-xs font-black flex items-center justify-center shrink-0">
                    {initialsForName(user.fullName)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{user.fullName}</p>
                    <p className="text-xs text-[#808080] truncate">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => void handleLogout()}
                  className="wc-btn-outlined w-full disabled:opacity-60"
                >
                  {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                  {loggingOut ? "Signing out..." : "Log out"}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-6">
                <Link
                  href="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="text-base font-medium text-white underline underline-offset-4"
                >
                  Log In
                </Link>
                <Link
                  href="/auth?mode=signup"
                  onClick={() => setMobileOpen(false)}
                  className="wc-btn-primary"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </aside>
      )}
    </>
  );
}
