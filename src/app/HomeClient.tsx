"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin, Star, Trophy } from "lucide-react";
import { initialsForName } from "@/lib/media";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LeaderboardModal } from "@/components/LeaderboardModal";
import { useTheme } from "@/components/ThemeProvider";
import type { Freelancer } from "@/types";
import type { BookingReviewRecord } from "@/types/creator";

const SHOWCASE_DISCIPLINES = [
  {
    name: "Reel Editing",
    href: "/explore",
    image:
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fm=webp&fit=crop&w=960&q=82",
    lightImage: "/images/disciplines/reel-editing-light.webp",
    alt: "Video editing timeline for short-form reels",
  },
  {
    name: "4K Cinema",
    href: "/explore",
    image: "/images/disciplines/4k-cinema.webp",
    lightImage: "/images/disciplines/4k-cinema-light.webp",
    alt: "Rigged 4K cinema camera on a film set",
  },
  {
    name: "Photo Retouch",
    href: "/explore",
    image: "/images/disciplines/photo-retouch.webp",
    lightImage: "/images/disciplines/photo-retouch-light.webp",
    alt: "Color-calibrated monitor showing portrait before and after retouching",
  },
  {
    name: "Color Grading",
    href: "/explore",
    image: "/images/disciplines/color-grading.webp",
    lightImage: "/images/disciplines/color-grading-light.webp",
    alt: "Cinema color grading suite with trackball console and scopes",
  },
  {
    name: "Wedding Film",
    href: "/explore",
    image:
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fm=webp&fit=crop&w=960&q=82",
    lightImage: "/images/disciplines/wedding-film-light.webp",
    alt: "Cinematic outdoor wedding couple shot",
  },
  {
    name: "Podcast Production",
    href: "/explore",
    image: "/images/disciplines/podcast-production.webp",
    lightImage: "/images/disciplines/podcast-production-light.webp",
    alt: "Acoustic video podcast studio with broadcast microphones",
  },
];

function DisciplineRow({
  name,
  href,
  image,
  lightImage,
  alt,
}: {
  name: string;
  href: string;
  image: string;
  lightImage: string;
  alt: string;
}) {
  const [hovered, setHovered] = useState(false);
  const { theme } = useTheme();
  const activeImage = theme === "dark" ? image : lightImage;

  return (
    <li
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="border-b border-[var(--border-strong)] first:border-t py-6 sm:py-8 relative flex items-center"
    >
      <Link
        href={href}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className={`wc-discipline-link font-display uppercase text-[clamp(3.25rem,11vw,10rem)] lg:text-[clamp(4rem,8vw,7rem)] leading-[1.02] relative z-10 pr-4 ${
          hovered ? "is-active" : ""
        }`}
      >
        {name}
      </Link>
      <img
        src={activeImage}
        alt={hovered ? alt : ""}
        aria-hidden={!hovered}
        loading="lazy"
        decoding="async"
        className={`hidden sm:block pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-[300px] lg:w-[420px] aspect-video object-cover rounded-xl z-[5] transition-all duration-500 shadow-xl shadow-black/15 ring-1 ring-black/10 dark:shadow-2xl dark:shadow-black/70 dark:ring-white/10 ${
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

function cleanCreatorName(raw?: string | null): string {
  const name = (raw || "").trim();
  if (!name) return "WellCraft Creator";
  // Never expose raw email addresses in public home/leaderboard surfaces.
  return name.includes("@") ? name.split("@")[0] || "Creator" : name;
}

function rankCreators(list: Freelancer[]): Freelancer[] {
  return [...list].sort((a, b) => {
    const aHasEmailName = (a.name || "").includes("@") ? 1 : 0;
    const bHasEmailName = (b.name || "").includes("@") ? 1 : 0;
    if (aHasEmailName !== bHasEmailName) return aHasEmailName - bHasEmailName;
    if ((b.completedOrders ?? 0) !== (a.completedOrders ?? 0)) {
      return (b.completedOrders ?? 0) - (a.completedOrders ?? 0);
    }
    const aRated = (a.reviewCount ?? 0) > 0 ? Number(a.rating) || 0 : 0;
    const bRated = (b.reviewCount ?? 0) > 0 ? Number(b.rating) || 0 : 0;
    if (bRated !== aRated) return bRated - aRated;
    if ((b.reviewCount ?? 0) !== (a.reviewCount ?? 0)) {
      return (b.reviewCount ?? 0) - (a.reviewCount ?? 0);
    }
    const aAvatar = a.avatarUrl ? 1 : 0;
    const bAvatar = b.avatarUrl ? 1 : 0;
    if (bAvatar !== aAvatar) return bAvatar - aAvatar;
    const aLoc = a.location && a.location.toLowerCase() !== "location not set" ? 1 : 0;
    const bLoc = b.location && b.location.toLowerCase() !== "location not set" ? 1 : 0;
    if (bLoc !== aLoc) return bLoc - aLoc;
    return (b.skills?.length ?? 0) - (a.skills?.length ?? 0);
  });
}

function CrewPreviewCard({
  creator,
  rank,
  variant,
  className = "",
}: {
  creator: Freelancer;
  rank: number;
  variant: "feature" | "side" | "compact";
  className?: string;
}) {
  const [imgBroken, setImgBroken] = useState(false);
  const name = cleanCreatorName(creator.name);
  const specialty =
    Array.isArray(creator.skills) && creator.skills[0]?.trim()
      ? creator.skills[0].trim()
      : (creator.category || "").trim();
  const location =
    creator.location && creator.location.toLowerCase() !== "location not set"
      ? creator.location
      : "";
  const ratingNum = Number(creator.rating);
  const reviewCount = Number(creator.reviewCount ?? 0);
  const hasRealRating = reviewCount > 0 && Number.isFinite(ratingNum) && ratingNum > 0;
  const orders = Number(creator.completedOrders ?? 0);
  const showPhoto = Boolean(creator.avatarUrl) && !imgBroken;

  if (variant === "compact") {
    return (
      <Link
        href={`/freelancers/${creator.id}`}
        className={`group flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--elevated)] hover:border-[var(--accent-border)] p-3.5 shadow-[var(--shadow-card)] transition-all duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
      >
        {showPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={creator.avatarUrl}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setImgBroken(true)}
            className="w-11 h-11 rounded-full object-cover ring-1 ring-[var(--border-strong)] bg-[var(--elevated)] shrink-0"
          />
        ) : (
          <span className="w-11 h-11 rounded-full bg-[var(--elevated)] ring-1 ring-[var(--border-strong)] text-[var(--fg)] text-xs font-bold flex items-center justify-center shrink-0">
            {creator.initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-[var(--subtle)] tabular-nums">
              {String(rank).padStart(2, "0")}
            </span>
            {!hasRealRating && (
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                New
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-[var(--fg)] truncate group-hover:text-[var(--accent)] transition-colors">
            {name}
          </p>
          <p className="text-[11px] text-[var(--subtle)] truncate">
            {[specialty, location].filter(Boolean).join(" · ") || "WellCraft creator"}
          </p>
        </div>
        <ArrowUpRight className="w-4 h-4 text-[var(--subtle)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
      </Link>
    );
  }

  const isFeature = variant === "feature";

  return (
    <Link
      href={`/freelancers/${creator.id}`}
      className={`group block rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border)] overflow-hidden shadow-[var(--shadow-card)] transition-all duration-300 ease-out hover:-translate-y-1.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
    >
      <div className={`relative w-full overflow-hidden bg-[var(--elevated)] ${isFeature ? "aspect-[4/3]" : "aspect-[5/3]"}`}>
        {showPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={highResAvatar(creator.avatarUrl)}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setImgBroken(true)}
            className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_30%_25%,var(--accent-soft),transparent_65%)]">
            <span className={`${isFeature ? "text-3xl" : "text-2xl"} font-black tracking-[-0.03em] text-[var(--fg)]/80`}>
              {creator.initials}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 to-transparent"
        />
        <span className="absolute top-2.5 left-2.5 rounded-full bg-black/65 backdrop-blur-sm border border-white/15 px-2 py-0.5 text-[10px] font-bold tracking-[0.12em] uppercase text-white tabular-nums">
          #{String(rank).padStart(2, "0")}
        </span>
        {hasRealRating && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur-sm border border-white/15 px-2 py-0.5 text-[10.5px] font-semibold text-white tabular-nums">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            {ratingNum.toFixed(1)}
          </span>
        )}
      </div>

      <div className="p-3.5 space-y-1.5 min-w-0">
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className={`${isFeature ? "text-[15px]" : "text-sm"} font-bold text-[var(--fg)] truncate group-hover:text-[var(--accent)] transition-colors`}>
              {name}
            </p>
            {specialty && (
              <p className="text-[11px] font-medium text-[var(--muted)] truncate mt-0.5">
                {specialty}
              </p>
            )}
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 mt-0.5 text-[var(--subtle)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
        </div>

        {(location || orders > 0) && (
          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[10.5px] text-[var(--subtle)] min-w-0">
            {location ? (
              <span className="inline-flex items-center gap-1 min-w-0 truncate">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{location}</span>
              </span>
            ) : (
              <span />
            )}
            {orders > 0 && (
              <span className="tabular-nums whitespace-nowrap shrink-0 font-medium text-[var(--muted)]">
                {orders} {orders === 1 ? "order" : "orders"}
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}

export function HomeClient({
  freelancers,
  reviews,
}: {
  freelancers: Freelancer[];
  reviews: BookingReviewRecord[];
}) {
  const [activeCreatorIdx, setActiveCreatorIdx] = useState(0);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [bgReady, setBgReady] = useState(false);
  const heroVisualRef = useRef<HTMLDivElement>(null);
  const darkHeroImgRef = useRef<HTMLImageElement>(null);
  const lightHeroImgRef = useRef<HTMLImageElement>(null);
  const trustedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const activeImg =
      document.documentElement.dataset.theme === "dark"
        ? darkHeroImgRef.current
        : lightHeroImgRef.current;
    if (activeImg?.complete) {
      setBgReady(true);
      return;
    }
    const timer = window.setTimeout(() => setBgReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const updateHeroVisual = () => {
      const bar = trustedRef.current;
      const visual = heroVisualRef.current;
      if (!bar || !visual) return;
      const vh = window.innerHeight || 1;
      const top = bar.getBoundingClientRect().top;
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

  const rankedCreators = rankCreators(freelancers);
  const topThree = rankedCreators.slice(0, 3);
  const safeActiveIdx = activeCreatorIdx < topThree.length ? activeCreatorIdx : 0;
  const featuredCreator = topThree[safeActiveIdx] ?? null;
  const marqueeHalf =
    reviews.length === 0
      ? []
      : Array.from(
          { length: Math.max(1, Math.ceil(6 / reviews.length)) },
          () => reviews
        ).flat();
  const marqueeDuration = `${Math.max(28, marqueeHalf.length * 8)}s`;

  return (
    <>
      <div
        ref={heroVisualRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none will-change-[opacity] wc-hero-backdrop"
        style={{ opacity: 1 }}
      >
        <div className="wc-hero-layer wc-hero-layer-dark absolute inset-0">
          <img
            ref={darkHeroImgRef}
            src="/images/hero-bg.webp"
            alt=""
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            onLoad={() => {
              if (document.documentElement.dataset.theme === "dark") setBgReady(true);
            }}
            onError={() => {
              if (document.documentElement.dataset.theme === "dark") setBgReady(true);
            }}
            className="wc-hero-img w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/70 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/45 to-transparent" />
        </div>
        <div className="wc-hero-layer wc-hero-layer-light absolute inset-0">
          <img
            ref={lightHeroImgRef}
            src="/images/hero-bg-light.webp"
            alt=""
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            onLoad={() => {
              if (document.documentElement.dataset.theme !== "dark") setBgReady(true);
            }}
            onError={() => {
              if (document.documentElement.dataset.theme !== "dark") setBgReady(true);
            }}
            className="wc-hero-img w-full h-full object-cover opacity-95"
          />
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[var(--bg)]/65 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[var(--bg)] via-[var(--bg)]/35 to-transparent" />
        </div>
      </div>

      {/* No z-index on this wrapper or <main> so .wc-hero-negative blends directly against heroVisualRef */}
      <div
        className={`flex flex-col flex-1 ${
          bgReady ? "" : "opacity-0 pointer-events-none"
        }`}
      >
      <Navbar transparentOnTop />
      <main className="flex-1">
        {/* 1. FULL-BLEED EDITORIAL HERO */}
        <section className="relative min-h-screen lg:min-h-0 flex flex-col items-center justify-center lg:justify-start wc-hero-section">
          <div className="wc-container flex flex-col items-center justify-center text-center pt-28 pb-32 gap-7 sm:gap-9 lg:pt-[68px] lg:pb-8 lg:gap-5">
            <p className="wc-eyebrow wc-hero-negative lg:!text-[8.5px]">Creative production network</p>
            <h1 className="wc-hero-negative font-display uppercase text-[clamp(3.75rem,12vw,11rem)] lg:text-[5rem] xl:text-[5.75rem] 2xl:text-[7rem] leading-[1.02] tracking-[-0.01em]">
              Make
              <br />
              Dream
              <br />
              Shoots Work
            </h1>

            <p className="relative z-10 text-base sm:text-lg lg:text-[13px] font-semibold text-[var(--fg)] max-w-[460px] lg:max-w-[340px] leading-snug rounded-2xl px-4 py-2.5 backdrop-blur-md bg-white/75 dark:bg-transparent dark:backdrop-blur-none dark:px-0 dark:py-0">
              WellCraft is the all-in-one creative production platform where brands
              and camera crews bring stories to life.
            </p>

            <div className="relative z-10 flex w-full max-w-sm sm:max-w-none flex-col sm:flex-row items-center justify-center gap-3 lg:gap-2.5">
              <Link
                href="/explore"
                className="wc-btn-outlined w-full sm:w-auto px-7 py-3.5 lg:!px-5 lg:!py-2.5 lg:!text-[11px] backdrop-blur-md shadow-sm"
                style={{ backgroundColor: "rgba(var(--bg-rgb), 0.78)" }}
              >
                Browse talent
              </Link>
              <Link href="/auth?mode=signup" className="wc-btn-primary w-full sm:w-auto px-7 py-3.5 lg:!px-5 lg:!py-2.5 lg:!text-[11px] shadow-md">
                Get started
              </Link>
            </div>
          </div>

          <div ref={trustedRef} className="absolute inset-x-0 bottom-6 sm:bottom-10 lg:relative lg:inset-auto lg:w-full lg:pb-8 px-5">
            <div className="wc-hero-negative flex flex-wrap items-center justify-center gap-x-5 sm:gap-x-10 lg:gap-x-7 gap-y-2 opacity-85">
              <span className="w-full sm:w-auto text-center text-[10px] sm:text-xs lg:text-[9px] font-medium tracking-[0.18em] uppercase opacity-75">
                Core crafts
              </span>
              {["REEL EDITING", "4K CINEMA", "COLOR GRADING", "PHOTO RETOUCH", "WEDDING FILM"].map(
                (craft) => (
                  <span
                    key={craft}
                    className="text-[10px] sm:text-sm lg:text-[10px] font-black tracking-[0.14em] sm:tracking-[0.18em] uppercase"
                  >
                    {craft}
                  </span>
                )
              )}
            </div>
          </div>
        </section>

        {/* 2. DISCOVER TOP CREATORS */}
        <section className="relative z-10 bg-[var(--bg)] pt-14 sm:pt-18 lg:pt-20 pb-0">
          <div className="wc-container grid lg:grid-cols-12 gap-10 lg:gap-10 xl:gap-14 items-center">
            {/* Left (~45%): Editorial statement + CTAs */}
            <div className="lg:col-span-5 space-y-5">
              <p className="wc-eyebrow">Top creators</p>
              <h2 className="text-[clamp(2.25rem,4.6vw,3.35rem)] lg:text-[clamp(2.1rem,3.4vw,3.25rem)] font-black leading-[0.99] tracking-[-0.03em] text-[var(--fg)]">
                Meet the crew
                <br />
                brands trust
              </h2>
              <p className="text-[var(--muted)] text-sm sm:text-[15px] leading-relaxed max-w-[38ch]">
                Vetted editors, shooters, and colorists with real work on file — review portfolios and start a brief directly.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/explore" className="wc-btn-primary">
                  Explore creators
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/explore?view=showcase" className="wc-btn-outlined">
                  View showcase
                </Link>
              </div>
              {rankedCreators.length > 0 && (
                <div className="pt-2 flex items-center gap-3 text-xs text-[var(--subtle)]">
                  <div className="flex -space-x-2 shrink-0" aria-hidden="true">
                    {rankedCreators.slice(0, 4).map((c) =>
                      c.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={c.id}
                          src={c.avatarUrl}
                          alt=""
                          loading="lazy"
                          className="w-6 h-6 rounded-full object-cover ring-2 ring-[var(--bg)] bg-[var(--elevated)]"
                        />
                      ) : (
                        <span
                          key={c.id}
                          className="w-6 h-6 rounded-full bg-[var(--elevated)] ring-2 ring-[var(--bg)] text-[9px] font-bold text-[var(--muted)] flex items-center justify-center"
                        >
                          {c.initials}
                        </span>
                      )
                    )}
                  </div>
                  <span className="tabular-nums">
                    <span className="font-semibold text-[var(--fg)]">{rankedCreators.length}</span>{" "}
                    {rankedCreators.length === 1 ? "creator" : "creators"} on the roster
                  </span>
                </div>
              )}
            </div>

            {/* Right (~55%): Asymmetric staggered creator showcase */}
            <div className="lg:col-span-7 min-w-0">
              {topThree.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-[var(--fg)]">Roster opening soon</p>
                  <p className="text-xs text-[var(--subtle)] max-w-xs mx-auto">
                    Real creators appear here automatically as they publish their studio profiles.
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop staggered asymmetric composition */}
                  <div className="hidden lg:block relative min-h-[368px] xl:min-h-[385px] w-full">
                    {/* Subtle network connectors suggesting connected talent */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 600 380"
                      fill="none"
                      className="pointer-events-none absolute inset-0 w-full h-full opacity-60"
                    >
                      <path
                        d="M 160 115 C 260 60, 340 85, 435 140"
                        stroke="var(--border-strong)"
                        strokeWidth="1"
                        strokeDasharray="3 5"
                      />
                      <path
                        d="M 155 210 C 205 270, 260 295, 315 295"
                        stroke="var(--border-strong)"
                        strokeWidth="1"
                        strokeDasharray="3 5"
                      />
                      <path
                        d="M 445 210 C 425 265, 385 292, 345 298"
                        stroke="var(--border-strong)"
                        strokeWidth="1"
                        strokeDasharray="3 5"
                      />
                      <circle cx="300" cy="78" r="2.5" fill="var(--accent)" fillOpacity="0.65" />
                      <circle cx="215" cy="264" r="2" fill="var(--subtle)" fillOpacity="0.55" />
                    </svg>

                    <CrewPreviewCard
                      creator={topThree[0]}
                      rank={1}
                      variant="feature"
                      className="relative z-10 hover:z-30 w-[50%] max-w-[270px]"
                    />

                    {topThree[1] && (
                      <CrewPreviewCard
                        creator={topThree[1]}
                        rank={2}
                        variant="side"
                        className="absolute top-6 xl:top-8 right-0 z-20 hover:z-30 w-[46%] max-w-[248px]"
                      />
                    )}

                    {topThree[2] && (
                      <CrewPreviewCard
                        creator={topThree[2]}
                        rank={3}
                        variant="compact"
                        className="absolute bottom-0 left-[24%] xl:left-[26%] z-20 hover:z-30 w-[54%] max-w-[280px]"
                      />
                    )}
                  </div>

                  {/* Tablet & Mobile clean stack (zero overlap / overflow) */}
                  <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <CrewPreviewCard
                      creator={topThree[0]}
                      rank={1}
                      variant="feature"
                      className="w-full"
                    />
                    {topThree[1] && (
                      <CrewPreviewCard
                        creator={topThree[1]}
                        rank={2}
                        variant="feature"
                        className="w-full"
                      />
                    )}
                    {topThree[2] && (
                      <CrewPreviewCard
                        creator={topThree[2]}
                        rank={3}
                        variant="compact"
                        className="sm:col-span-2 w-full"
                      />
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="mt-10 sm:mt-12 relative w-full overflow-hidden border-y border-white/10 bg-black min-h-[540px] sm:min-h-[640px] lg:min-h-[700px] wc-dark-stage">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {bgReady && topThree.map((creator, idx) =>
                creator.avatarUrl ? (
                  <img
                    key={`ambient-${creator.id}`}
                    src={highResAvatar(creator.avatarUrl)}
                    alt=""
                    loading={idx === safeActiveIdx ? "eager" : "lazy"}
                    decoding="async"
                    className={`absolute inset-0 w-full h-full object-cover scale-125 blur-[88px] saturate-[1.85] brightness-[0.65] transition-opacity duration-700 ${
                      idx === safeActiveIdx ? "opacity-60" : "opacity-0"
                    }`}
                  />
                ) : null
              )}
              <div className="absolute -top-28 -left-20 h-[28rem] w-[28rem] rounded-full bg-[var(--accent)]/15 blur-[110px]" />
              <div className="absolute -bottom-24 right-10 h-[28rem] w-[28rem] rounded-full bg-[#30f1c7]/10 blur-[110px]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_80%_at_65%_45%,transparent_0%,rgba(0,0,0,0.45)_62%,rgba(0,0,0,0.92)_100%)]" />
            </div>

            {bgReady && topThree.length > 0 && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-end justify-center sm:justify-end">
                {topThree.map((creator, idx) =>
                  creator.avatarUrl ? (
                    <img
                      key={`portrait-${creator.id}`}
                      src={highResAvatar(creator.avatarUrl)}
                      alt={cleanCreatorName(creator.name)}
                      loading={idx === safeActiveIdx ? "eager" : "lazy"}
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
              {!featuredCreator ? (
                <div className="flex-1 flex flex-col items-start justify-center max-w-xl gap-5">
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--fg)]/75">
                    No creators yet
                  </span>
                  <h3 className="font-display uppercase text-[clamp(2.5rem,6vw,5rem)] leading-[1.02] text-[var(--fg)]">
                    Roster opening soon
                  </h3>
                  <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed max-w-md">
                    Creator profiles appear here automatically once real creators sign up and publish their studio details.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Link href="/auth?mode=signup" className="wc-btn-primary !px-5 !py-3 text-sm">Join as a creator</Link>
                    <Link href="/explore" className="wc-btn-outlined !px-5 !py-3 text-sm">Explore marketplace</Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-nowrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-white/15 bg-black/35 backdrop-blur-md px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.1em] sm:tracking-[0.16em] text-[var(--fg)]/85 shrink-0">
                        Top<span className="hidden sm:inline"> Performer</span> #{String(safeActiveIdx + 1).padStart(2, "0")}
                      </span>
                      <span className="text-xs text-[var(--fg)]/60 hidden sm:inline truncate">
                        {(featuredCreator.reviewCount ?? 0) > 0
                          ? `${(Number.isFinite(Number(featuredCreator.rating)) ? Number(featuredCreator.rating) : 0).toFixed(1)} rating`
                          : "New on WellCraft"}
                      </span>
                    </div>

                    {rankedCreators.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setLeaderboardOpen(true)}
                        aria-haspopup="dialog"
                        aria-expanded={leaderboardOpen}
                        className="wc-glass-btn shrink-0 whitespace-nowrap"
                      >
                        <Trophy className="w-3.5 h-3.5 text-[#c4b5fd]" />
                        <span>Leaderboard</span>
                        <span className="wc-glass-btn-count">{rankedCreators.length}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
                    {(() => {
                      const displayName = cleanCreatorName(featuredCreator.name);
                      const nameParts = displayName.split(/\s+/).filter(Boolean);
                      const firstName = nameParts[0] || "WellCraft";
                      const restName = nameParts.slice(1).join(" ");
                      const topSkill = Array.isArray(featuredCreator.skills) ? featuredCreator.skills[0] : "";
                      const hasLocation =
                        featuredCreator.location &&
                        featuredCreator.location.toLowerCase() !== "location not set";
                      return (
                        <div className="max-w-xl">
                          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--fg)]/55 mb-2.5">Featured creator</p>
                          <h3 className="font-display uppercase text-[clamp(2.75rem,6.5vw,5.75rem)] leading-[1.02] text-[var(--fg)]">
                            {firstName}
                            {restName && <span className="block text-[var(--fg)]/70">{restName}</span>}
                          </h3>
                          <p className="mt-4 text-sm sm:text-base text-[#d4d4d4] max-w-md leading-relaxed">
                            {topSkill || "Top creator"}
                            {hasLocation ? ` based in ${featuredCreator.location}` : ""}. Trusted for quality delivery and clean communication.
                          </p>
                          <div className="mt-6 flex flex-wrap gap-2.5">
                            <Link href={`/freelancers/${featuredCreator.id}`} className="wc-btn-primary !px-5 !py-3 text-sm">View profile</Link>
                            <Link href={`/messages?start_creator=${featuredCreator.id}`} prefetch={false} className="wc-btn-outlined !px-5 !py-3 text-sm">Message</Link>
                          </div>
                        </div>
                      );
                    })()}

                    {topThree.length > 1 && (
                      <div className="flex items-center gap-6 border-t lg:border-t-0 border-white/10 pt-4 lg:pt-0 shrink-0">
                        {topThree.map((creator, idx) => (
                          <button
                            key={creator.id}
                            type="button"
                            onClick={() => setActiveCreatorIdx(idx)}
                            onMouseEnter={() => setActiveCreatorIdx(idx)}
                            onFocus={() => setActiveCreatorIdx(idx)}
                            className={`group text-left pb-1.5 border-b transition-colors cursor-pointer ${
                              idx === safeActiveIdx
                                ? "border-[#a974ff] text-[var(--fg)]"
                                : "border-transparent text-[var(--fg)]/45 hover:text-[var(--fg)]/80 hover:border-white/30"
                            }`}
                          >
                            <span className={`block text-[10px] font-semibold tabular-nums tracking-[0.14em] ${idx === safeActiveIdx ? "text-[var(--accent)]" : "text-[var(--fg)]/35"}`}>
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="text-xs font-medium whitespace-nowrap">
                              {cleanCreatorName(creator.name).split(/\s+/)[0] || "Creator"}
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

          <LeaderboardModal
            open={leaderboardOpen}
            creators={rankedCreators}
            onClose={() => setLeaderboardOpen(false)}
          />
        </section>

        {/* 3. WHY TRUST WELLCRAFT */}
        <section className="relative z-10 bg-[var(--bg)] py-20 sm:py-24 lg:py-32">
          <div className="wc-container grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
              <p className="wc-eyebrow">Why trust WellCraft</p>
              <h2 className="text-[clamp(2.2rem,4.2vw,3.9rem)] font-black leading-[1.03] tracking-[-0.025em] text-[var(--fg)]">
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

            <ol className="lg:col-span-7 divide-y divide-[#262626] border-y border-[var(--border)]">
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
                  <span className="col-span-2 sm:col-span-2 font-display text-3xl sm:text-5xl leading-none text-[#4d4d4d] group-hover:text-[var(--accent)] transition-colors tabular-nums">
                    0{idx + 1}
                  </span>
                  <div className="col-span-10 sm:col-span-10 space-y-2 transition-transform duration-300 group-hover:translate-x-1">
                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-[-0.015em] text-[var(--fg)] leading-snug">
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
        <section className="relative z-10 bg-[var(--bg)] py-20 lg:py-24">
          <div className="wc-container">
          <div className="max-w-md space-y-4">
            <p className="wc-eyebrow">The work we do</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--fg)] leading-tight">
              Who&apos;s shooting with WellCraft?
            </h2>
            <p className="text-base text-[var(--muted)] leading-relaxed">
              Go behind the scenes across our highest-demand video editing, cinema
              production, and commercial retouching pipelines.
            </p>
          </div>

          <ul className="my-12 relative isolate bg-[var(--bg)]">
            {SHOWCASE_DISCIPLINES.map((item) => (
              <DisciplineRow key={item.name} {...item} />
            ))}
          </ul>

          <Link href="/explore" className="wc-btn-outlined w-full sm:w-auto">
            See all disciplines
            <ArrowRight className="w-4 h-4" />
          </Link>
          </div>
        </section>

        {/* 5. INFINITE HORIZONTAL TESTIMONIAL MARQUEE */}
        <section className="relative z-10 bg-[var(--bg)] border-t border-[var(--border)] pt-16">
          <div className="wc-container text-center mb-10">
            <p className="wc-eyebrow mb-3">Client reviews</p>
            <h2 className="text-3xl sm:text-4xl font-black text-[var(--fg)]">
              Reviews from completed projects
            </h2>
            <p className="text-sm text-[var(--subtle)] mt-3">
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
              {reviews.length === 0 ? (
                <p className="text-sm text-[var(--subtle)] text-center px-4">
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
                          className="w-[260px] sm:w-[440px] pr-6 sm:pr-24 shrink-0"
                        >
                          <article className="flex flex-col items-center text-center">
                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#1a1a1a] border border-[var(--border-strong)] flex items-center justify-center text-lg font-black text-[var(--fg)]">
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
                              <p className="text-xl sm:text-2xl font-extrabold leading-[1.2] text-[var(--fg)] mt-3">
                                &ldquo;{review.comment || "Completed project reviewed."}&rdquo;
                              </p>
                              <footer className="mt-5 text-sm text-[var(--subtle)]">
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
      <div className="relative z-10 bg-[var(--bg)]">
        <Footer />
      </div>
      </div>
    </>
  );
}
