"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import type { Freelancer } from "@/types";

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

const TESTIMONIALS = [
  {
    quote:
      "The only vetted production crew fulfillment network we trust in India. Zero guesswork when booking 4K shooters outside Mumbai.",
    author: "Colleen D., Creative Ops, Kala Studios",
    initials: "CD",
  },
  {
    quote:
      "We hired a DOP, Reel Editor, and Colorist in 24 hours. To quote our founder, it was the sharpest campaign video we’ve ever shipped.",
    author: "Kabir S., Video Lead, Frameshift",
    initials: "KS",
  },
  {
    quote:
      "It is the cleanest platform for freelance cinematographers and reel editors. Sharp briefs, WebP/WebM reviews, and fast payouts.",
    author: "Rohan Verma, Director/DOP, Bengaluru",
    initials: "RV",
  },
  {
    quote:
      "I joined WellCraft and booked two commercial shoot packages in my first week. Everything from brief to escrow is seamless.",
    author: "Maya Kapoor, Photo Retoucher, Delhi",
    initials: "MK",
  },
  {
    quote:
      "Love the turnaround speed. Consistent editing projects every week and zero chasing invoices.",
    author: "Aarav Mehta, Reel Editor, Mumbai",
    initials: "AM",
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

export default function HomePage() {
  const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
  const [activeCreatorIdx, setActiveCreatorIdx] = useState<number>(0);
  const heroVisualRef = useRef<HTMLDivElement>(null);
  const trustedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/freelancers")
      .then((res) => res.json())
      .then((data) => setFreelancers(data.freelancers ?? []))
      .catch(() => setFreelancers([]));
  }, []);

  useEffect(() => {
    if (freelancers.length < 2) return;
    const timer = setInterval(() => {
      setActiveCreatorIdx((prev) => (prev + 1) % freelancers.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [freelancers.length]);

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

  const featuredCreator = freelancers[activeCreatorIdx];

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

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link href="/explore" className="wc-btn-outlined px-7 py-3.5">
                Browse talent
              </Link>
              <Link href="/auth" className="wc-btn-primary px-7 py-3.5">
                Get started
              </Link>
            </div>
          </div>

          <div ref={trustedRef} className="absolute inset-x-0 bottom-8 sm:bottom-10 z-10 px-5">
            <div className="flex flex-wrap items-center justify-center gap-x-8 sm:gap-x-12 gap-y-3 text-white/60">
              <span className="text-xs font-medium tracking-wide text-white/50">
                Trusted by
              </span>
              {["KALA STUDIOS", "FRAMESHIFT", "MONOLITH", "VERVE MEDIA", "STUDIO 24"].map(
                (brand) => (
                  <span
                    key={brand}
                    className="text-xs sm:text-sm font-black tracking-[0.18em] uppercase"
                  >
                    {brand}
                  </span>
                )
              )}
            </div>
          </div>
        </section>

        {/* 2. DISCOVER TALENT — AUTO-CYCLING CREATOR STACK */}
        <section className="wc-container py-20 lg:py-28">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 relative">
              <div className="relative aspect-square max-w-[520px] mx-auto w-full rounded-3xl overflow-hidden bg-[#0f0f0f] border border-white/10 shadow-2xl shadow-black/60 ring-1 ring-white/5">
                {freelancers.length > 0 ? (
                  freelancers.map((creator, idx) => (
                    <img
                      key={creator.id}
                      src={creator.demos[0]?.thumbnail ?? creator.avatarUrl}
                      alt={creator.name}
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                        idx === activeCreatorIdx ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  ))
                ) : (
                  <img
                    src="https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fm=webp&fit=crop&w=900&q=85"
                    alt="Creator studio reel"
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25 pointer-events-none" />

                {featuredCreator && (
                  <Link
                    href={`/freelancers/${featuredCreator.id}`}
                    className="absolute bottom-5 left-5 right-5 sm:right-auto sm:min-w-[290px] bg-white text-black rounded-xl p-3.5 flex items-center justify-between gap-4 shadow-2xl hover:bg-white/95 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={featuredCreator.avatarUrl}
                        alt={featuredCreator.name}
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-tight truncate">
                          {featuredCreator.name}
                        </p>
                        <p className="text-xs text-neutral-600 flex items-center gap-1 truncate mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {featuredCreator.location}
                        </p>
                      </div>
                    </div>
                    <span className="bg-black text-white text-xs font-semibold px-3.5 py-2 rounded-full shrink-0">
                      Hire
                    </span>
                  </Link>
                )}
              </div>

              {freelancers.length > 1 && (
                <div className="flex justify-center gap-2 mt-4">
                  {freelancers.map((creator, idx) => (
                    <button
                      key={creator.id}
                      type="button"
                      onClick={() => setActiveCreatorIdx(idx)}
                      aria-label={`Show creator ${creator.name}`}
                      aria-current={idx === activeCreatorIdx}
                      className="group flex h-6 w-6 items-center justify-center cursor-pointer"
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-all duration-300 ${
                          idx === activeCreatorIdx
                            ? "w-7 bg-white"
                            : "w-1.5 bg-white/30 group-hover:bg-white/60"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-6 max-w-xl">
              <p className="wc-eyebrow">Discover talent</p>
              <h2 className="text-[clamp(2.25rem,4.3vw,4rem)] font-black leading-[1.06] tracking-[-0.02em] text-white">
                A universe of creators at your fingertips
              </h2>
              <p className="text-base text-[#b3b3b3] leading-relaxed">
                WellCraft is a one-stop studio for your brand&apos;s content needs. Book 4K
                Sony FX3 shooters, high-retention Reel editors, colorists, and photo
                retouchers—every deliverable reviewed in WebP &amp; WebM and protected by
                milestone escrow.
              </p>
              <div className="pt-2">
                <Link href="/explore" className="wc-btn-outlined">
                  Discover creators
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3. CREW MANAGEMENT PLATFORM */}
        <section className="wc-container py-20 lg:py-28">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5 space-y-6 order-2 lg:order-1">
              <p className="wc-eyebrow">Crew management platform</p>
              <h2 className="text-[clamp(2.25rem,4.3vw,4rem)] font-black leading-[1.06] tracking-[-0.02em] text-white">
                Transform your brand into a creative powerhouse
              </h2>
              <p className="text-base text-[#b3b3b3] leading-relaxed">
                Production cycles are faster. Social feeds need more stories. Build a
                trusted crew of shooters, editors, and retouchers—and run briefs, reviews,
                and payouts in one clean workspace.
              </p>
              <div className="pt-2">
                <Link href="/dashboard/client" className="wc-btn-outlined">
                  Explore crew workspace
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 order-1 lg:order-2">
              <div className="rounded-3xl border border-[#262626] bg-gradient-to-b from-[#141414] to-[#0b0b0b] p-6 sm:p-8 shadow-2xl shadow-black/40">
                <div className="flex items-start justify-between gap-4 pb-6">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="wc-crew-pulse absolute inline-flex h-full w-full rounded-full bg-[#30f1c7]/50" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#30f1c7]" />
                      </span>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8c8c8c]">
                        Active crew
                      </p>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold leading-tight text-white">
                      Brand Film + 15 Reels
                    </p>
                  </div>
                  <span className="font-display text-3xl leading-none text-[#30f1c7]">
                    {String(freelancers.length || 4).padStart(2, "0")}
                  </span>
                </div>

                <ul className="border-t border-[#262626]">
                  {freelancers.map((f) => (
                    <li key={f.id} className="border-b border-[#262626] last:border-0">
                      <Link
                        href={`/freelancers/${f.id}`}
                        className="group -mx-2 flex items-center gap-4 rounded-xl px-2 py-4 transition-colors hover:bg-white/[0.03]"
                      >
                        <img
                          src={f.avatarUrl}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-white/10"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white transition-colors group-hover:text-[#a974ff]">
                            {f.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#808080]">
                            {f.role}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 -translate-x-1 text-[#666666] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:text-white group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 pt-6">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#808080]">Campaign progress</span>
                    <span className="font-semibold text-white">68%</span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-[#262626]">
                    <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-[#a974ff] to-[#30f1c7]" />
                  </div>
                </div>
              </div>
            </div>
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

          <Link href="/explore" className="wc-btn-outlined">
            See all disciplines
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* 5. INFINITE HORIZONTAL TESTIMONIAL MARQUEE */}
        <section className="border-t border-[#1f1f1f] pt-16">
          <div className="wc-container text-center mb-10">
            <p className="wc-eyebrow mb-3">Client reviews</p>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Loved by creators &amp; brands
            </h2>
            <p className="text-sm text-[#808080] mt-3">
              Real words from teams shipping with WellCraft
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

          <div className="wc-marquee-track">
            {[0, 1].map((dup) => (
              <ul
                key={dup}
                aria-hidden={dup === 1 || undefined}
                className="flex shrink-0 items-start"
              >
                {TESTIMONIALS.map((t) => (
                  <li
                    key={`${dup}-${t.author}`}
                    className="w-[300px] sm:w-[462px] mr-8 sm:mr-32 shrink-0"
                  >
                    <article className="flex flex-col items-center text-center">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#1a1a1a] border border-[#333333] flex items-center justify-center text-lg font-black text-white">
                        {t.initials}
                      </div>
                      <blockquote className="mt-6">
                        <p className="text-2xl sm:text-4xl font-extrabold leading-[1.12] text-white">
                          &ldquo;{t.quote}&rdquo;
                        </p>
                        <footer className="mt-5 text-sm text-[#999999]">
                          — {t.author}
                        </footer>
                      </blockquote>
                    </article>
                  </li>
                ))}
              </ul>
            ))}
          </div>
          </aside>
        </section>
      </main>

      <Footer />
    </div>
  );
}