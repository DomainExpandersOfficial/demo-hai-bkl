"use client";

import { useEffect, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ServiceCard } from "@/components/ServiceCard";
import { CREATOR_CATEGORIES, type ServiceItem } from "@/types";

export default function ExplorePage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [maxPrice, setMaxPrice] = useState<number>(2000);
  const [query, setQuery] = useState<string>("");

  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => setServices(data.services ?? []))
      .catch(() => setServices([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = services.filter((s) => {
    const matchCat = selectedCategory === "All" || s.category === selectedCategory;
    const matchPrice = s.price <= maxPrice;
    const matchQuery =
      !query.trim() ||
      s.title.toLowerCase().includes(query.toLowerCase()) ||
      s.freelancerName.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchPrice && matchQuery;
  });

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="wc-container py-12 sm:py-16 w-full flex-1">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#262626] mb-10">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
              Marketplace
            </p>
            <h1 className="font-display uppercase text-5xl sm:text-7xl leading-[0.9] text-white">
              Discover Services
            </h1>
            <p className="text-sm text-[#999999]">
              {loading
                ? "Loading services..."
                : `Showing ${filtered.length} vetted video, reel & photo packages`}
            </p>
          </div>

          <div className="flex items-center bg-[#0f0f0f] border border-[#262626] focus-within:border-white/60 rounded-full px-4 py-2.5 w-full md:w-80 transition">
            <Search className="w-4 h-4 text-[#808080] mr-2.5 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by keyword or creator..."
              className="w-full text-sm text-white placeholder:text-[#666666] bg-transparent focus:outline-none"
            />
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-3 space-y-6">
            <div className="bg-[#0f0f0f] p-6 rounded-2xl border border-[#262626] space-y-6 sticky top-28">
              <div className="flex items-center gap-2 font-bold text-sm text-white">
                <SlidersHorizontal className="w-4 h-4 text-[#a974ff]" />
                Filters
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#808080] mb-3">
                  Category
                </p>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All")}
                    className={`w-full text-left text-sm px-3 py-2 rounded-lg transition cursor-pointer ${
                      selectedCategory === "All"
                        ? "bg-white text-black font-semibold"
                        : "text-[#b3b3b3] hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    All Categories
                  </button>
                  {CREATOR_CATEGORIES.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setSelectedCategory(c)}
                      className={`w-full text-left text-sm px-3 py-2 rounded-lg transition cursor-pointer ${
                        selectedCategory === c
                          ? "bg-white text-black font-semibold"
                          : "text-[#b3b3b3] hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-[#262626]">
                <div className="flex items-center justify-between text-xs font-semibold text-white mb-3">
                  <span>Max Budget</span>
                  <span className="text-[#30f1c7]">${maxPrice}</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={2000}
                  step={50}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-[#a974ff] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#666666] mt-1">
                  <span>$50</span>
                  <span>$2,000</span>
                </div>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-9">
            {loading ? (
              <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-12 text-center text-sm text-[#999999]">
                Fetching services from `/api/services`...
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-12 text-center space-y-2">
                <p className="text-base font-bold text-white">No services found</p>
                <p className="text-xs text-[#999999]">
                  Try widening your budget or clearing your keyword filter.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filtered.map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
