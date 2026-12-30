"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  X,
  Briefcase,
  Clock,
  BadgeIndianRupee,
  Image as ImageIcon,
  Play,
  ArrowUpRight,
  ArrowUpDown,
} from "lucide-react";
import Link from "next/link";
import { ServiceCard } from "@/components/ServiceCard";
import { CreatorCard } from "@/components/CreatorCard";
import { CREATOR_CATEGORIES, type Freelancer, type ServiceItem } from "@/types";
import type { ShowcaseRecord } from "@/types/creator";
import { detectCountryFromBrowser, formatMoneyFromUsd } from "@/lib/format";
import { initialsForName, toWebPUrl } from "@/lib/media";

type ServiceSort = "newest" | "price_asc" | "price_desc" | "rating";
type CreatorSort = "newest" | "rating" | "name";

export function ExploreClient({
  initialServices,
  initialShowcasePosts,
  initialCreators,
  initialView,
}: {
  initialServices: ServiceItem[];
  initialShowcasePosts: ShowcaseRecord[];
  initialCreators: Freelancer[];
  initialView: "services" | "showcase" | "creators";
}) {
  const priceCeiling = useMemo(
    () =>
      Math.max(
        2000,
        ...initialServices.map((s) => Math.ceil((Number(s.price) || 0) / 50) * 50)
      ),
    [initialServices]
  );

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedSkill, setSelectedSkill] = useState<string>("All");
  const [selectedLocation, setSelectedLocation] = useState<string>("All");
  const [minRating, setMinRating] = useState<number>(0);
  const [creatorSort, setCreatorSort] = useState<CreatorSort>("newest");
  const [maxPrice, setMaxPrice] = useState<number>(priceCeiling);
  const [maxDeliveryDays, setMaxDeliveryDays] = useState<number>(30);
  const [sortBy, setSortBy] = useState<ServiceSort>("newest");
  const [query, setQuery] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState<"services" | "showcase" | "creators">(initialView);
  const [countryCode, setCountryCode] = useState("US");
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    setCountryCode(detectCountryFromBrowser());
    setNowMs(Date.now());
    const params = new URLSearchParams(window.location.search);
    const v = params.get("view");
    if (v === "showcase" || v === "creators" || v === "services") {
      setView(v);
    }
    const cat = params.get("category");
    if (cat && (CREATOR_CATEGORIES as readonly string[]).includes(cat)) {
      setSelectedCategory(cat);
    }
  }, []);

  const budgetLabel = formatMoneyFromUsd(maxPrice, { countryCode });
  const q = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    const matches = initialServices.filter((s) => {
      const matchCat = selectedCategory === "All" || s.category === selectedCategory;
      const matchPrice = Number(s.price ?? 0) <= maxPrice;
      const matchDelivery = Number(s.deliveryDays ?? 0) <= maxDeliveryDays;
      const matchQuery =
        !q ||
        (s.title ?? "").toLowerCase().includes(q) ||
        (s.category ?? "").toLowerCase().includes(q) ||
        (s.freelancerName ?? "").toLowerCase().includes(q) ||
        (Array.isArray(s.freelancerSkills) &&
          s.freelancerSkills.some((sk) => sk.toLowerCase().includes(q)));
      return matchCat && matchPrice && matchQuery && matchDelivery;
    });

    const sorted = [...matches];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => Number(a.price ?? 0) - Number(b.price ?? 0));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => Number(b.price ?? 0) - Number(a.price ?? 0));
    } else if (sortBy === "rating") {
      sorted.sort((a, b) => {
        const ra = (a.reviewCount ?? 0) > 0 ? Number(a.rating ?? 0) : -1;
        const rb = (b.reviewCount ?? 0) > 0 ? Number(b.rating ?? 0) : -1;
        if (rb !== ra) return rb - ra;
        return Number(b.reviewCount ?? 0) - Number(a.reviewCount ?? 0);
      });
    } else {
      sorted.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
    }
    return sorted;
  }, [initialServices, selectedCategory, maxPrice, maxDeliveryDays, q, sortBy]);

  const filteredShowcase = initialShowcasePosts.filter((post) => {
    const matchCat = selectedCategory === "All" || post.category === selectedCategory;
    const tags = Array.isArray(post.tags) ? post.tags : [];
    const hay = [post.title, post.description, post.category, post.creator?.full_name, ...tags]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return matchCat && (!q || hay.includes(q));
  });

  const creatorLocations = useMemo(() => {
    const unique = new Set<string>();
    for (const c of initialCreators) {
      const loc = (c.location ?? "").trim();
      if (loc && loc.toLowerCase() !== "location not set") unique.add(loc);
    }
    return [...unique].sort((a, b) => a.localeCompare(b));
  }, [initialCreators]);

  const creatorSkills = useMemo(() => {
    const unique = new Set<string>();
    for (const c of initialCreators) {
      if (!Array.isArray(c.skills)) continue;
      for (const sk of c.skills) {
        const clean = sk.trim();
        if (clean) unique.add(clean);
      }
    }
    return [...unique].sort((a, b) => a.localeCompare(b));
  }, [initialCreators]);

  const filteredCreators = useMemo(() => {
    const catLower = selectedCategory.toLowerCase();
    const skillLower = selectedSkill.toLowerCase();
    const locLower = selectedLocation.toLowerCase();

    const matches = initialCreators.filter((creator) => {
      const matchCat =
        selectedCategory === "All" ||
        (creator.category ?? "").toLowerCase() === catLower ||
        (creator.role ?? "").toLowerCase().includes(catLower) ||
        (creator.skills ?? []).some((sk) => sk.toLowerCase().includes(catLower));

      const matchSkill =
        selectedSkill === "All" ||
        (creator.skills ?? []).some((sk) => sk.trim().toLowerCase() === skillLower);

      const rawLoc = (creator.location ?? "").trim().toLowerCase();
      const matchLoc = selectedLocation === "All" || rawLoc === locLower;

      const hasRating = (creator.reviewCount ?? 0) > 0 && Number.isFinite(Number(creator.rating));
      const matchRating = minRating === 0 || (hasRating && Number(creator.rating) >= minRating);

      const hay = [
        creator.name,
        creator.role,
        creator.category,
        creator.bio,
        rawLoc === "location not set" ? "" : creator.location,
        ...(creator.skills ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchCat && matchSkill && matchLoc && matchRating && (!q || hay.includes(q));
    });

    const sorted = [...matches];
    if (creatorSort === "rating") {
      sorted.sort((a, b) => {
        const ra = (a.reviewCount ?? 0) > 0 ? Number(a.rating ?? 0) : -1;
        const rb = (b.reviewCount ?? 0) > 0 ? Number(b.rating ?? 0) : -1;
        if (rb !== ra) return rb - ra;
        return Number(b.reviewCount ?? 0) - Number(a.reviewCount ?? 0);
      });
    } else if (creatorSort === "name") {
      sorted.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    } else {
      sorted.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
    }
    return sorted;
  }, [initialCreators, selectedCategory, selectedSkill, selectedLocation, minRating, q, creatorSort]);

  const activeFilterCount =
    (selectedCategory !== "All" ? 1 : 0) +
    (view === "services" && maxPrice !== priceCeiling ? 1 : 0) +
    (view === "services" && maxDeliveryDays !== 30 ? 1 : 0) +
    (view === "creators" && selectedSkill !== "All" ? 1 : 0) +
    (view === "creators" && selectedLocation !== "All" ? 1 : 0) +
    (view === "creators" && minRating > 0 ? 1 : 0);

  function clearFilters() {
    setSelectedCategory("All");
    setSelectedSkill("All");
    setSelectedLocation("All");
    setMinRating(0);
    setCreatorSort("newest");
    setMaxPrice(priceCeiling);
    setMaxDeliveryDays(30);
    setSortBy("newest");
    setQuery("");
  }

  return (
    <main className="flex-1 pt-8 sm:pt-10 pb-16">
      <div className="wc-container space-y-8">
        <div className="space-y-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
            Hire freelance talent
          </p>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="font-display uppercase text-[clamp(2.2rem,5.5vw,4.6rem)] leading-[0.95] tracking-[-0.02em] text-white">
                {view === "services"
                  ? "Find the right creator for your project"
                  : view === "creators"
                    ? "Browse verified WellCraft creators"
                    : "Explore creator work & services"}
              </h1>
              <p className="text-[#b3b3b3] text-sm sm:text-base mt-3 max-w-2xl leading-relaxed">
                {view === "services"
                  ? "Browse freelance services from verified creators. Compare packages, delivery time, and pricing before you book."
                  : view === "creators"
                    ? "Connect directly with verified video editors, shooters, and colorists — view portfolios or start a message."
                    : "See real published work from creators, then hire the right person for your project from the same place."}
              </p>
            </div>
            <div className="relative w-full lg:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  view === "services"
                    ? "Search services, skills, or creators..."
                    : view === "creators"
                      ? "Search creators by name, skill, or city..."
                      : "Search showcase, creators, or categories..."
                }
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-[#0f0f0f] border border-[#2a2a2a] text-sm text-white placeholder:text-[#666666] focus:outline-none focus:border-[#a974ff]/60 transition"
              />
            </div>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-[#262626] bg-[#0f0f0f] p-1 max-w-full overflow-x-auto">
            {(
              [
                ["services", "Services"],
                ["creators", `Creators (${initialCreators.length})`],
                ["showcase", "Showcase"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                  view === key ? "bg-white text-black" : "text-[#b3b3b3] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border border-[#1f1f1f] bg-[#0b0b0b] rounded-2xl p-3 sm:p-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                showFilters || activeFilterCount > 0
                  ? "bg-white text-black border-white"
                  : "bg-[#141414] text-white border-[#2f2f2f] hover:border-[#555]"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-black text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {selectedCategory !== "All" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs bg-[#161616] border border-[#333] text-[#e5e5e5] hover:border-[#666] cursor-pointer"
              >
                {selectedCategory} <X className="w-3 h-3" />
              </button>
            )}
            {view === "services" && maxPrice !== priceCeiling && (
              <button
                type="button"
                onClick={() => setMaxPrice(priceCeiling)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs bg-[#161616] border border-[#333] text-[#e5e5e5] hover:border-[#666] cursor-pointer"
              >
                Up to {budgetLabel} <X className="w-3 h-3" />
              </button>
            )}
            {view === "services" && maxDeliveryDays !== 30 && (
              <button
                type="button"
                onClick={() => setMaxDeliveryDays(30)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs bg-[#161616] border border-[#333] text-[#e5e5e5] hover:border-[#666] cursor-pointer"
              >
                Within {maxDeliveryDays} days <X className="w-3 h-3" />
              </button>
            )}
            {view === "creators" && selectedSkill !== "All" && (
              <button
                type="button"
                onClick={() => setSelectedSkill("All")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs bg-[#161616] border border-[#a974ff]/40 text-[#decaff] hover:border-[#a974ff] cursor-pointer"
              >
                {selectedSkill} <X className="w-3 h-3" />
              </button>
            )}
            {view === "creators" && selectedLocation !== "All" && (
              <button
                type="button"
                onClick={() => setSelectedLocation("All")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs bg-[#161616] border border-[#333] text-[#e5e5e5] hover:border-[#666] cursor-pointer"
              >
                {selectedLocation} <X className="w-3 h-3" />
              </button>
            )}
            {view === "creators" && minRating > 0 && (
              <button
                type="button"
                onClick={() => setMinRating(0)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs bg-[#161616] border border-[#333] text-[#e5e5e5] hover:border-[#666] cursor-pointer"
              >
                {minRating}+ ★ <X className="w-3 h-3" />
              </button>
            )}
            {(activeFilterCount > 0 || q) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-[#a974ff] hover:text-white font-semibold px-2 cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-between sm:justify-end">
            {view === "services" && (
              <label className="inline-flex items-center gap-2 rounded-xl border border-[#2a2a2a] bg-[#141414] px-3 py-2 text-xs text-[#a1a1aa] focus-within:border-[#a974ff]/70 transition">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#8a8a8a] shrink-0" />
                <span className="sr-only">Sort services</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as ServiceSort)}
                  className="bg-transparent text-xs font-medium text-white outline-none cursor-pointer pr-1"
                >
                  <option value="newest" className="bg-[#111] text-white">Newest</option>
                  <option value="price_asc" className="bg-[#111] text-white">Price: Low to High</option>
                  <option value="price_desc" className="bg-[#111] text-white">Price: High to Low</option>
                  <option value="rating" className="bg-[#111] text-white">Top Rated</option>
                </select>
              </label>
            )}
            {view === "creators" && (
              <label className="inline-flex items-center gap-2 rounded-xl border border-[#2a2a2a] bg-[#141414] px-3 py-2 text-xs text-[#a1a1aa] focus-within:border-[#a974ff]/70 transition">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#8a8a8a] shrink-0" />
                <span className="sr-only">Sort creators</span>
                <select
                  value={creatorSort}
                  onChange={(e) => setCreatorSort(e.target.value as CreatorSort)}
                  className="bg-transparent text-xs font-medium text-white outline-none cursor-pointer pr-1"
                >
                  <option value="newest" className="bg-[#111] text-white">Newest creators</option>
                  <option value="rating" className="bg-[#111] text-white">Highest rated</option>
                  <option value="name" className="bg-[#111] text-white">Name: A–Z</option>
                </select>
              </label>
            )}
            <p className="text-xs text-[#8a8a8a] whitespace-nowrap">
              <span className="text-white font-semibold tabular-nums">
                {view === "services"
                  ? filtered.length
                  : view === "creators"
                    ? filteredCreators.length
                    : filteredShowcase.length}
              </span>{" "}
              {view === "services"
                ? filtered.length === 1
                  ? "service"
                  : "services"
                : view === "creators"
                  ? filteredCreators.length === 1
                    ? "creator"
                    : "creators"
                  : filteredShowcase.length === 1
                    ? "project"
                    : "projects"}
            </p>
          </div>
        </div>

        {view === "services" && (
          <div className="flex items-center gap-2 min-w-0 max-w-full overflow-x-auto pb-1 -mt-3">
            {["All", ...CREATOR_CATEGORIES].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] ${
                    active
                      ? "bg-[#a974ff] border-[#a974ff] text-black font-semibold"
                      : "bg-[#0e0e0f] border-white/[0.08] text-[#b3b3b3] hover:text-white hover:border-white/25"
                  }`}
                >
                  {cat === "All" ? "All categories" : cat}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {showFilters && (
            <aside className="lg:col-span-3">
              <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] overflow-hidden lg:sticky lg:top-28">
                <div className="px-5 py-4 border-b border-[#262626] flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm text-white">Filters</p>
                    <p className="text-[11px] text-[#808080] mt-0.5">
                      {view === "creators"
                        ? "Refine creators"
                        : view === "showcase"
                          ? "Refine showcase"
                          : "Refine freelance services"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    className="p-2 rounded-lg hover:bg-white/5 text-[#999] hover:text-white transition cursor-pointer"
                    aria-label="Close filters"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-6">
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Briefcase className="w-3.5 h-3.5 text-[#a974ff]" />
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9a9a9a]">
                        Category
                      </p>
                    </div>
                    <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory("All")}
                        className={`w-full text-left text-sm px-3 py-2.5 rounded-lg transition cursor-pointer border ${
                          selectedCategory === "All"
                            ? "bg-white text-black font-semibold border-white"
                            : "text-[#cfcfcf] border-transparent hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        All categories
                      </button>
                      {CREATOR_CATEGORIES.map((c) => (
                        <button
                          type="button"
                          key={c}
                          onClick={() => setSelectedCategory(c)}
                          className={`w-full text-left text-sm px-3 py-2.5 rounded-lg transition cursor-pointer border ${
                            selectedCategory === c
                              ? "bg-white text-black font-semibold border-white"
                              : "text-[#cfcfcf] border-transparent hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  {view === "services" && (
                    <>
                      <div className="pt-5 border-t border-[#262626]">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <BadgeIndianRupee className="w-3.5 h-3.5 text-[#30f1c7]" />
                            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9a9a9a]">
                              Max budget
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-[#30f1c7]">{budgetLabel}</span>
                        </div>
                        <p className="text-[10px] text-[#777] mb-2">
                          Prices auto-convert by location (base USD).
                        </p>
                        <input
                          type="range"
                          min={50}
                          max={priceCeiling}
                          step={50}
                          value={maxPrice}
                          onChange={(e) => setMaxPrice(Number(e.target.value))}
                          className="w-full accent-[#a974ff] cursor-pointer"
                        />
                        <div className="flex justify-between text-[11px] text-[#666666] mt-2">
                          <span>{formatMoneyFromUsd(50, { countryCode })}</span>
                          <span>{formatMoneyFromUsd(priceCeiling, { countryCode })}</span>
                        </div>
                      </div>

                      <div className="pt-5 border-t border-[#262626]">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-[#a974ff]" />
                            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9a9a9a]">
                              Delivery time
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-white">
                            Up to {maxDeliveryDays} days
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={30}
                          step={1}
                          value={maxDeliveryDays}
                          onChange={(e) => setMaxDeliveryDays(Number(e.target.value))}
                          className="w-full accent-[#a974ff] cursor-pointer"
                        />
                        <div className="flex justify-between text-[11px] text-[#666666] mt-2">
                          <span>1 day</span>
                          <span>30 days</span>
                        </div>
                      </div>
                    </>
                  )}

                  {view === "creators" && (
                    <>
                      {creatorSkills.length > 0 && (
                        <div className="pt-5 border-t border-[#262626]">
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9a9a9a] mb-2.5">
                            Skill
                          </p>
                          <select
                            value={selectedSkill}
                            onChange={(e) => setSelectedSkill(e.target.value)}
                            className="w-full rounded-xl border border-[#2a2a2a] bg-[#141414] px-3 py-2.5 text-sm text-white outline-none focus:border-[#a974ff]/70 cursor-pointer"
                          >
                            <option value="All" className="bg-[#111] text-white">All skills</option>
                            {creatorSkills.map((sk) => (
                              <option key={sk} value={sk} className="bg-[#111] text-white">
                                {sk}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {creatorLocations.length > 0 && (
                        <div className="pt-5 border-t border-[#262626]">
                          <div className="flex items-center gap-2 mb-2.5">
                            <MapPin className="w-3.5 h-3.5 text-[#a974ff]" />
                            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9a9a9a]">
                              Location
                            </p>
                          </div>
                          <select
                            value={selectedLocation}
                            onChange={(e) => setSelectedLocation(e.target.value)}
                            className="w-full rounded-xl border border-[#2a2a2a] bg-[#141414] px-3 py-2.5 text-sm text-white outline-none focus:border-[#a974ff]/70 cursor-pointer"
                          >
                            <option value="All" className="bg-[#111] text-white">All locations</option>
                            {creatorLocations.map((loc) => (
                              <option key={loc} value={loc} className="bg-[#111] text-white">
                                {loc}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="pt-5 border-t border-[#262626]">
                        <div className="flex items-center gap-2 mb-2.5">
                          <Star className="w-3.5 h-3.5 text-amber-400" />
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9a9a9a]">
                            Minimum rating
                          </p>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[0, 3, 4, 4.5].map((value) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => setMinRating(value)}
                              className={`rounded-lg border py-1.5 text-xs font-medium transition cursor-pointer ${
                                minRating === value
                                  ? "border-[#a974ff] bg-[#a974ff]/15 text-[#decaff]"
                                  : "border-[#2a2a2a] bg-[#141414] text-[#b3b3b3] hover:text-white hover:border-[#444]"
                              }`}
                            >
                              {value === 0 ? "Any" : `${value}+`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={clearFilters}
                    className="w-full text-sm font-semibold text-[#cfcfcf] border border-[#333] rounded-xl py-2.5 hover:border-[#666] hover:text-white transition cursor-pointer"
                  >
                    Clear all filters
                  </button>
                </div>
              </div>
            </aside>
          )}

          <div className={showFilters ? "lg:col-span-9" : "lg:col-span-12"}>
            {view === "services" ? (
              filtered.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#0e0e0f] px-6 py-20 text-center space-y-4">
                  <div className="mx-auto w-11 h-11 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#8a8a8a]">
                    <Search className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-white font-semibold text-base">No services match your search</p>
                    <p className="text-[#8a8a8a] text-sm max-w-md mx-auto">
                      Try another keyword, switch category, or reset your filters to browse all available services.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:bg-white hover:text-black transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff]"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : (
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 ${
                    showFilters ? "lg:grid-cols-2 xl:grid-cols-3" : "lg:grid-cols-3 xl:grid-cols-4"
                  } gap-5`}
                >
                  {filtered.map((service) => (
                    <ServiceCard key={service.id} service={service} countryCode={countryCode} />
                  ))}
                </div>
              )
            ) : view === "creators" ? (
              filteredCreators.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#111113] px-6 py-20 text-center space-y-4">
                  <div className="mx-auto w-11 h-11 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#8a8a8a]">
                    <Search className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-white font-semibold text-base">No creators match your filters</p>
                    <p className="text-[#8a8a8a] text-sm max-w-md mx-auto">
                      Try a different keyword, skill, location, or reset your filters to view all creators.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:bg-white hover:text-black transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff]"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : (
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 ${
                    showFilters ? "lg:grid-cols-2 xl:grid-cols-3" : "lg:grid-cols-3 xl:grid-cols-4"
                  } gap-4`}
                >
                  {filteredCreators.map((creator) => (
                    <CreatorCard
                      key={creator.id}
                      creator={creator}
                      nowMs={nowMs}
                      activeSkill={selectedSkill}
                      onSkillClick={(sk) => setSelectedSkill((prev) => (prev === sk ? "All" : sk))}
                    />
                  ))}
                </div>
              )
            ) : filteredShowcase.length === 0 ? (
              <div className="rounded-2xl border border-[#262626] bg-[#0f0f0f] py-16 text-center space-y-3">
                <p className="text-white font-semibold">No showcase projects found</p>
                <p className="text-[#808080] text-sm max-w-md mx-auto">
                  Try a different category or search. Published creator work will appear here.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-semibold text-[#a974ff] hover:text-white cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  showFilters ? "xl:grid-cols-2" : "xl:grid-cols-3"
                } gap-5`}
              >
                {filteredShowcase.map((post) => {
                  const mediaList = Array.isArray(post.media) ? post.media : [];
                  const media =
                    mediaList.find((m) => m?.media_type === "video" && m.public_url) ??
                    mediaList.find((m) => Boolean(m?.public_url));
                  return (
                    <article
                      key={post.id}
                      className="group bg-[#0f0f0f] rounded-2xl border border-[#262626] overflow-hidden flex flex-col hover:border-white/30 transition"
                    >
                      <div
                        className="wc-dark-stage relative aspect-video bg-[#080808] overflow-hidden"
                        onMouseEnter={(e) => {
                          const v = e.currentTarget.querySelector("video");
                          if (v) {
                            v.currentTime = 0;
                            void v.play().catch(() => {});
                          }
                        }}
                        onMouseLeave={(e) => {
                          const v = e.currentTarget.querySelector("video");
                          if (v) {
                            v.pause();
                            v.currentTime = 0;
                          }
                        }}
                      >
                        {media?.media_type === "video" ? (
                          <video
                            src={media.public_url}
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        ) : media?.public_url ? (
                          <img
                            src={media.public_url}
                            alt={post.title}
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center text-[#666666]">
                            <ImageIcon className="w-8 h-8" />
                          </div>
                        )}
                        {media?.media_type === "video" && (
                          <>
                            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
                            <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 border border-white/20 flex items-center justify-center pointer-events-none group-hover:opacity-0 transition">
                              <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                            </span>
                            <span className="absolute bottom-3 left-3 text-[10px] font-semibold tracking-wide text-white/90 bg-black/60 border border-white/10 rounded px-2 py-1 pointer-events-none">
                              Hover to preview
                            </span>
                          </>
                        )}
                      </div>
                      <div className="p-5 flex-1 flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                          {post.creator?.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={toWebPUrl(post.creator.avatar_url)}
                              alt={post.creator.full_name || "WellCraft Creator"}
                              loading="lazy"
                              className="w-7 h-7 rounded-full object-cover border border-white/15 shrink-0 bg-[#1a1a1d]"
                            />
                          ) : (
                            <span className="w-7 h-7 rounded-full bg-[#1b1340] border border-[#a974ff]/30 text-[#a974ff] flex items-center justify-center text-[10px] font-black shrink-0">
                              {initialsForName(post.creator?.full_name)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {post.creator?.full_name ?? "WellCraft Creator"}
                            </p>
                            <p className="text-[10px] text-[#808080] truncate">
                              {post.creator?.headline || post.category || "Creator"}
                            </p>
                          </div>
                        </div>
                        <h2 className="text-base font-bold text-white leading-snug">{post.title}</h2>
                        {post.description && (
                          <p className="text-xs text-[#999999] leading-relaxed line-clamp-3">
                            {post.description}
                          </p>
                        )}
                        {Array.isArray(post.tags) && post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-auto pt-2">
                            {post.tags.slice(0, 4).map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] font-semibold px-2 py-1 rounded-full bg-[#1a1a1a] border border-[#333333] text-[#b3b3b3]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center gap-4 pt-2">
                          <Link
                            href={`/freelancers/${post.creator_id}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a974ff] hover:text-white transition"
                          >
                            View creator <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                          <Link
                            href={`/messages?start_creator=${post.creator_id}`}
                            prefetch={false}
                            className="text-xs font-semibold text-[#b3b3b3] hover:text-white transition"
                          >
                            Message
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
