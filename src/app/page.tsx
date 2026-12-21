"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin, Star } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { initialsForName } from "@/lib/media";
import type { Freelancer } from "@/types";
import type { BookingReviewRecord } from "@/types/creator";

const SHOWCASE_DISCIPLINES = [
  {
    name: "Reel Editing",
    href: "/explore",
    image:
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fm=webp&fit=crop&w=800&q=80",
  },
  {
    name: "4K Cinema",
    href: "/explore",
    image:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fm=webp&fit=crop&w=800&q=80",
  },
  {
    name: "Photo Retouch",
    href: "/explore",
    image:
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fm=webp&fit=crop&w=800&q=80",
  },
  {
    name: "Color Grading",
    href: "/explore",
    image:
      "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fm=webp&fit=crop&w=800&q=80",
  },
  {
    name: "Wedding Film",
    href: "/explore",
    image:
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fm=webp&fit=crop&w=800&q=80",
  },
  {
    name: "Podcast Production",
    href: "/explore",
    image:
      "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fm=webp&fit=crop&w=800&q=80",
  },
];

function DisciplineRow({
  name,
  href,
  image,
}: {
  name: string;
  href: string;
  image: string;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <li className="border-b border-[#4d4d4d] first:border-t py-6 sm:py-8 relative flex items-center">
      <Link
        href={href}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="font-display uppercase text-[clamp(3.25rem,11vw,10rem)] leading-[1.02] text-[#6e6e6e] hover:text-white focus-visible:text-white transition-colors duration-200 relative z-10 pr-4"
      >
        {name}
      </Link>
      <img
        src={image}
        alt=""
        aria-hidden="true"
        className={`hidden sm:block pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-[320px] lg:w-[460px] aspect-video object-cover rounded-xl z-0 transition-all duration-500 shadow-2xl shadow-black/70 ring-1 ring-white/10 ${
          hovered ? "opacity-100 scale-105" : "opacity-0 scale-95"
        }`}
      />
    </li>
  );
}

function highResAvatar(url?: string | null): string {
  if (typeof url !== "string" || !url) return "";
  if (!url.includes("images.unsplash.com")) return url;
  return url
    .replace(/([?&])w=\d+/, "$1w=1000")
    .replace(/([?&])q=\d+/, "$1q=85");
}

export default function HomePage() {
  const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
  const [creatorsLoaded, setCreatorsLoaded] = useState(false);
  const [reviews, setReviews] = useState<BookingReviewRecord[]>([]);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);
  const [activeCreatorIdx, setActiveCreatorIdx] = useState<number>(0);
  const heroVisualRef = useRef<HTMLDivElement>(null);
  const trustedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/freelancers")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setFreelancers(Array.isArray(data?.freelancers) ? data.freelancers : []))
      .catch(() => setFreelancers([]))
      .finally(() => setCreatorsLoaded(true));
  }, []);

  useEffect(() => {
    fetch("/api/reviews")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setReviews(Array.isArray(data?.reviews) ? data.reviews : []))
      .catch(() => setReviews([]))
      .finally(() => setReviewsLoaded(true));
  }, []);

  // Featured creator stays static unless user selects one.

  useEffect(() => {
    const updateHeroVisual = () => {
      const bar = trustedRef.current;
      const visual = heroVisualRef.current;
      if (!bar || !visual) return;
      const vh = window.innerHeight || 1;
      const top = bar.getBoundingClientRect().top;
      // Bar near bottom of viewport -> image fully visible; as it climbs, fade to 0
      const start = vh * 0.9;
      const end = vh * 0.12;
      const progress = (start - top) / (start - end);
      visual.style.opacity = String(Math.min(1, Math.max(0, 1 - progress)));
    };
    updateHeroVisual();
    window.addEventListener("scroll", updateHeroVisual, { passive: true });
    window.addEventListener("resize", updateHeroVisual);
    return () => {
      window.removeEventListener("scroll", updateHeroVisual);
      window.removeEventListener("resize", updateHeroVisual);
    };
  }, []);

  const safeActiveIdx = activeCreatorIdx < freelancers.length ? activeCreatorIdx : 0;
  const featuredCreator = freelancers[safeActiveIdx] ?? null;
  const marqueeHalf =
    reviews.length === 0
      ? []
      : Array.from(
          { length: Math.max(1, Math.ceil(6 / reviews.length)) },
          () => reviews
        ).flat();
  const marqueeDuration = `${Math.max(28, marqueeHalf.length * 8)}s`;

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar transparentOnTop />

      {/* Static hero visual — dims away as the "Trusted by" bar scrolls up */}
      <div
        ref={heroVisualRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none will-change-[opacity]"
        style={{ opacity: 1 }}
      >
        <img
          src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fm=webp&fit=crop&w=1600&q=85"
          alt=""
          className="w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/65 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/45 to-transparent" />
      </div>

      <main className="relative z-10 flex-1">
        {/* 1. FULL-BLEED EDITORIAL HERO — CAMERA / PRODUCTION VISUAL */}
        <section className="relative min-h-screen flex flex-col items-center justify-center">

          <div className="wc-container relative z-10 flex flex-col items-center justify-center text-center pt-28 pb-32 gap-7 sm:gap-9">
            <p className="wc-eyebrow">Creative production network</p>
            <h1 className="font-display uppercase text-white text-[clamp(3.75rem,12vw,11rem)] leading-[1.02] tracking-[-0.01em] drop-shadow-[0_4px_36px_rgba(0,0,0,0.4)]">
              Make
              <br />
              Dream
              <br />
              Shoots Work
            </h1>

            <p className="text-base sm:text-lg font-semibold text-white max-w-[460px] leading-snug">
              WellCraft is the all-in-one creative production platform where brands
              and camera crews bring stories to life.
            </p>

            <div className="flex w-full max-w-sm sm:max-w-none flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/explore" className="wc-btn-outlined w-full sm:w-auto px-7 py-3.5">
                Browse talent
              </Link>
              <Link href="/auth?mode=signup" className="wc-btn-primary w-full sm:w-auto px-7 py-3.5">
                Get started
              </Link>
            </div>
          </div>

          <div ref={trustedRef} className="absolute inset-x-0 bottom-6 sm:bottom-10 z-10 px-5">
            <div className="flex flex-wrap items-center justify-center gap-x-5 sm:gap-x-10 gap-y-2 text-white/60">
              <span className="w-full sm:w-auto text-center text-[10px] sm:text-xs font-medium tracking-[0.18em] uppercase text-white/45">
                Core crafts
              </span>
              {["REEL EDITING", "4K CINEMA", "COLOR GRADING", "PHOTO RETOUCH", "WEDDING FILM"].map(
                (craft) => (
                  <span
                    key={craft}
                    className="text-[10px] sm:text-sm font-black tracking-[0.14em] sm:tracking-[0.18em] uppercase"
                  >
                    {craft}
                  </span>
                )
              )}
            </div>
          </div>
        </section>

        {/* 2. DISCOVER TOP CREATORS */}
        <section className="pt-16 sm:pt-20 lg:pt-24 pb-0">
          <div className="wc-container grid lg:grid-cols-12 gap-8 lg:gap-10 items-end">
            <div className="lg:col-span-5 space-y-5">
              <p className="wc-eyebrow">Top creators</p>
              <h2 className="text-[clamp(2rem,4vw,3.8rem)] font-black leading-[1.04] tracking-[-0.02em] text-white max-w-xl">
                Meet the crew brands trust
              </h2>
              <p className="text-[#b3b3b3] text-sm sm:text-base leading-relaxed max-w-lg">
                Discover top-ranked creators, see real work, and start a conversation before you book.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/explore" className="wc-btn-primary">
                  Explore creators
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/explore?view=showcase" className="wc-btn-outlined">View showcase</Link>
              </div>
            </div>
            <div className="lg:col-span-7 flex lg:justify-end">
              <div className="grid grid-cols-3 gap-3 w-full max-w-md">
                <div className="rounded-xl border border-[#262626] bg-[#0f0f0f] p-3">
                  <p className="text-lg font-black text-white">{String(freelancers.length || 0).padStart(2,"0")}</p>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#8a8a8a] mt-1">Top creators</p>
                </div>
                <div className="rounded-xl border border-[#262626] bg-[#0f0f0f] p-3">
                  <p className="text-lg font-black text-white">Real</p>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#8a8a8a] mt-1">Work samples</p>
                </div>
                <div className="rounded-xl border border-[#262626] bg-[#0f0f0f] p-3">
                  <p className="text-lg font-black text-white">Direct</p>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#8a8a8a] mt-1">Messaging</p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-bleed Featured Creator showcase with dynamic ambient color bleed */}
          <div className="mt-10 sm:mt-12 relative w-full overflow-hidden border-y border-white/10 bg-black min-h-[540px] sm:min-h-[640px] lg:min-h-[700px]">
            {/* Ambient backdrop: creator's own blurred & saturated photo fills the entire section */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {freelancers.map((creator, idx) =>
                creator.avatarUrl ? (
                  <img
                    key={`ambient-${creator.id}`}
                    src={highResAvatar(creator.avatarUrl)}
                    alt=""
                    loading="eager"
                    decoding="async"
                    className={`absolute inset-0 w-full h-full object-cover scale-125 blur-[88px] saturate-[1.85] brightness-[0.65] transition-opacity duration-700 ${
                      idx === safeActiveIdx ? "opacity-60" : "opacity-0"
                    }`}
                  />
                ) : null
              )}
              <div className="absolute -top-28 -left-20 h-[28rem] w-[28rem] rounded-full bg-[#a974ff]/15 blur-[110px]" />
              <div className="absolute -bottom-24 right-10 h-[28rem] w-[28rem] rounded-full bg-[#30f1c7]/10 blur-[110px]" />
              {/* Soft edge vignette so ambient light fades organically into pure black */}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_80%_at_65%_45%,transparent_0%,rgba(0,0,0,0.45)_62%,rgba(0,0,0,0.92)_100%)]" />
            </div>

            {/* Foreground crisp high-res portraits crossfading with feathered seamless mask */}
            {freelancers.length > 0 && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-end justify-center sm:justify-end">
                {freelancers.map((creator, idx) =>
                  creator.avatarUrl ? (
                    <img
                      key={`portrait-${creator.id}`}
                      src={highResAvatar(creator.avatarUrl)}
                      alt={creator.name}
                      loading="eager"
                      fetchPriority={idx === 0 ? "high" : "auto"}
                      decoding="async"
                      className={`absolute bottom-0 right-1/2 translate-x-1/2 sm:translate-x-0 sm:right-[3vw] lg:right-[7vw] h-[88%] sm:h-[96%] w-[110%] sm:w-[62vw] lg:w-[46vw] max-w-[780px] object-cover object-top transition-all duration-700 [mask-image:radial-gradient(ellipse_66%_84%_at_52%_46%,black_28%,rgba(0,0,0,0.62)_54%,transparent_86%)] sm:[mask-image:radial-gradient(ellipse_56%_76%_at_50%_48%,black_22%,rgba(0,0,0,0.55)_50%,transparent_80%)] ${
                        idx === safeActiveIdx
                          ? "opacity-95 scale-100"
                          : "opacity-0 scale-[1.03]"
                      }`}
                    />
                  ) : null
                )}
              </div>
            )}

            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black via-black/55 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-full sm:w-[64%] bg-gradient-to-r from-black/85 via-black/45 to-transparent" />

            <div className="wc-container relative z-20 min-h-[540px] sm:min-h-[640px] lg:min-h-[700px] py-8 sm:py-12 flex flex-col justify-between">
              {!creatorsLoaded ? (
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-xs uppercase tracking-[0.18em] text-white/45 animate-pulse">Loading creators...</p>
                </div>
              ) : !featuredCreator ? (
                <div className="flex-1 flex flex-col items-start justify-center max-w-xl gap-5">
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75">
                    No creators yet
                  </span>
                  <h3 className="font-display uppercase text-[clamp(2.5rem,6vw,5rem)] leading-[1.02] text-white">
                    Roster opening soon
                  </h3>
                  <p className="text-sm sm:text-base text-[#b3b3b3] leading-relaxed max-w-md">
                    Creator profiles appear here automatically once real creators sign up and publish their studio details.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Link href="/auth" className="wc-btn-primary !px-5 !py-3 text-sm">Join as a creator</Link>
                    <Link href="/explore" className="wc-btn-outlined !px-5 !py-3 text-sm">Explore marketplace</Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/85">
                      Top Performer #{String(safeActiveIdx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-xs text-white/60 hidden sm:inline">
                      {(featuredCreator.reviewCount ?? 0) > 0
                        ? `${(Number.isFinite(Number(featuredCreator.rating)) ? Number(featuredCreator.rating) : 0).toFixed(1)} rating`
                        : "New on WellCraft"}
                    </span>
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
                    {(() => {
                      const nameParts = (featuredCreator.name || "WellCraft Creator").trim().split(/\s+/).filter(Boolean);
                      const firstName = nameParts[0] || "WellCraft";
                      const restName = nameParts.slice(1).join(" ") || "Creator";
                      const topSkill = Array.isArray(featuredCreator.skills) ? featuredCreator.skills[0] : "";
                      return (
                        <div className="max-w-xl">
                          <p className="text-[11px] uppercase tracking-[0.18em] text-white/55 mb-2.5">Featured creator</p>
                          <h3 className="font-display uppercase text-[clamp(2.75rem,6.5vw,5.75rem)] leading-[1.02] text-white">
                            {firstName}
                            <span className="block text-white/70">{restName}</span>
                          </h3>
                          <p className="mt-4 text-sm sm:text-base text-[#d4d4d4] max-w-md leading-relaxed">
                            {topSkill || "Top creator"} based in {featuredCreator.location || "India"}. Trusted for quality delivery and clean communication.
                          </p>
                          <div className="mt-6 flex flex-wrap gap-2.5">
                            <Link href={`/freelancers/${featuredCreator.id}`} className="wc-btn-primary !px-5 !py-3 text-sm">View profile</Link>
                            <Link href={`/messages?start_creator=${featuredCreator.id}`} className="wc-btn-outlined !px-5 !py-3 text-sm">Message</Link>
                          </div>
                        </div>
                      );
                    })()}

                    {freelancers.length > 1 && (
                      <div className="flex flex-wrap items-center gap-5 border-t lg:border-t-0 border-white/10 pt-4 lg:pt-0">
                        {freelancers.map((creator, idx) => (
                          <button
                            key={creator.id}
                            type="button"
                            onClick={() => setActiveCreatorIdx(idx)}
                            onMouseEnter={() => setActiveCreatorIdx(idx)}
                            onFocus={() => setActiveCreatorIdx(idx)}
                            className={`group text-left pb-1.5 border-b transition-colors cursor-pointer ${
                              idx === safeActiveIdx
                                ? "border-[#a974ff] text-white"
                                : "border-transparent text-white/45 hover:text-white/80 hover:border-white/30"
                            }`}
                          >
                            <span className={`block text-[10px] font-semibold tabular-nums tracking-[0.14em] ${idx === safeActiveIdx ? "text-[#a974ff]" : "text-white/35"}`}>
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="text-xs font-medium whitespace-nowrap">
                              {(creator.name || "Creator").trim().split(/\s+/)[0] || "Creator"}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* 3. WHY TRUST WELLCRAFT — EDITORIAL HAIRLINE LIST (NO CARDS) */}
        <section className="wc-container py-20 sm:py-24 lg:py-32">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
              <p className="wc-eyebrow">Why trust WellCraft</p>
              <h2 className="text-[clamp(2.2rem,4.2vw,3.9rem)] font-black leading-[1.03] tracking-[-0.025em] text-white">
                Built for serious creative work
              </h2>
              <p className="text-base text-[#a6a6a6] leading-relaxed max-w-md">
                Brands need more than pretty portfolios. WellCraft is designed to make hiring creators feel clear,
                safe, and professional — from first message to final delivery.
              </p>
              <div className="pt-2">
                <Link href="/about" className="wc-btn-outlined w-full sm:w-auto">
                  Meet the founders
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <ol className="lg:col-span-7 divide-y divide-[#262626] border-y border-[#262626]">
              {[
                {
                  title: "Verified creator profiles",
                  desc: "Real portfolios, service details, and public work samples help you evaluate before you book.",
                },
                {
                  title: "Clear project communication",
                  desc: "Message creators directly, discuss scope, and keep project context in one place.",
                },
                {
                  title: "Transparent booking flow",
                  desc: "Requests, status updates, and reviews create a clear trail for both clients and creators.",
                },
                {
                  title: "Built by people who care",
                  desc: "We’re building WellCraft to raise the quality bar for creative collaborations, not just list profiles.",
                },
              ].map((item, idx) => (
                <li
                  key={item.title}
                  className="group py-8 sm:py-10 grid grid-cols-12 gap-4 sm:gap-6 items-baseline transition-colors hover:border-[#4d4d4d]"
                >
                  <span className="col-span-2 sm:col-span-2 font-display text-3xl sm:text-5xl leading-none text-[#4d4d4d] group-hover:text-[#a974ff] transition-colors tabular-nums">
                    0{idx + 1}
                  </span>
                  <div className="col-span-10 sm:col-span-10 space-y-2 transition-transform duration-300 group-hover:translate-x-1">
                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-[-0.015em] text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#9a9a9a] leading-relaxed max-w-xl">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4. GIANT HOVER-PREVIEW DISCIPLINE LIST */}
        <section className="wc-container py-20 lg:py-24">
          <div className="max-w-md space-y-4">
            <p className="wc-eyebrow">The work we do</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Who&apos;s shooting with WellCraft?
            </h2>
            <p className="text-base text-[#b3b3b3] leading-relaxed">
              Go behind the scenes across our highest-demand video editing, cinema
              production, and commercial retouching pipelines.
            </p>
          </div>

          <ul className="my-12">
            {SHOWCASE_DISCIPLINES.map((item) => (
              <DisciplineRow key={item.name} {...item} />
            ))}
          </ul>

          <Link href="/explore" className="wc-btn-outlined w-full sm:w-auto">
            See all disciplines
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* 5. INFINITE HORIZONTAL TESTIMONIAL MARQUEE */}
        <section className="border-t border-[#1f1f1f] pt-16">
          <div className="wc-container text-center mb-10">
            <p className="wc-eyebrow mb-3">Client reviews</p>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Reviews from completed projects
            </h2>
            <p className="text-sm text-[#808080] mt-3">
              Verified feedback from clients who finished a booking
            </p>
          </div>
          <aside className="relative overflow-hidden pb-16">
          <div
            aria-hidden="true"
            className="wc-marquee-fade wc-marquee-fade-left pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-40 bg-gradient-to-r from-black to-transparent z-10"
          />
          <div
            aria-hidden="true"
            className="wc-marquee-fade wc-marquee-fade-right pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-40 bg-gradient-to-l from-black to-transparent z-10"
          />

          <div
            className={reviews.length === 0 ? "flex justify-center" : "wc-marquee-track"}
            style={reviews.length === 0 ? undefined : { animationDuration: marqueeDuration }}
          >
            {!reviewsLoaded ? (
              <p className="text-xs uppercase tracking-[0.18em] text-[#666666] text-center px-4 animate-pulse">
                Loading reviews...
              </p>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-[#808080] text-center px-4">
                No completed-project reviews yet. Reviews appear here after a client
                reviews a finished booking.
              </p>
            ) : (
              [0, 1].map((dup) => (
                <ul
                  key={dup}
                  aria-hidden={dup === 1 || undefined}
                  className="flex shrink-0 items-start"
                >
                  {marqueeHalf.map((review, idx) => {
                    const clientName = review.client_name || "WellCraft Client";
                    const initials = initialsForName(clientName);
                    const starCount = Math.min(5, Math.max(0, Math.round(Number(review.rating) || 0)));
                    const reviewDate = typeof review.created_at === "string" ? review.created_at.slice(0, 10) : "";

                    return (
                      <li
                        key={`${dup}-${review.id}-${idx}`}
                        className="w-[300px] sm:w-[440px] pr-10 sm:pr-24 shrink-0"
                      >
                        <article className="flex flex-col items-center text-center">
                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#1a1a1a] border border-[#333333] flex items-center justify-center text-lg font-black text-white">
                            {initials}
                          </div>
                          <blockquote className="mt-6">
                            <div className="flex items-center justify-center gap-1">
                              {Array.from({ length: starCount }).map((_, index) => (
                                <Star
                                  key={index}
                                  className="w-4 h-4 fill-amber-400 text-amber-400"
                                />
                              ))}
                            </div>
                            <p className="text-xl sm:text-2xl font-extrabold leading-[1.2] text-white mt-3">
                              &ldquo;{review.comment || "Completed project reviewed."}&rdquo;
                            </p>
                            <footer className="mt-5 text-sm text-[#999999]">
                              — {clientName}{reviewDate ? ` · ${reviewDate}` : ""}
                            </footer>
                          </blockquote>
                        </article>
                      </li>
                    );
                  })}
                </ul>
              ))
            )}
          </div>
          </aside>
        </section>
      </main>

      <Footer />
    </div>
  );
}