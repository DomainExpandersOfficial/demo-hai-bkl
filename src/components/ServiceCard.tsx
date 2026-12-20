"use client";

import Link from "next/link";
import { Star, Clock, Aperture, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { ServiceItem } from "@/types";
import { toWebPUrl } from "@/lib/media";
import { detectCountryFromBrowser, formatMoneyFromUsd } from "@/lib/format";

/** Maps a service category to a short production tag + icon color */
const CATEGORY_TAG: Record<string, { label: string; color: string }> = {
  "Reel Editing": { label: "REEL", color: "#a974ff" },
  "Video Recording": { label: "4K SHOOT", color: "#30f1c7" },
  "Photo Editing": { label: "RETOUCH", color: "#30c2f2" },
  "YouTube Editing": { label: "LONG-FORM", color: "#ff5975" },
  "Color Grading": { label: "GRADE", color: "#a974ff" },
  "Wedding & Event": { label: "EVENT", color: "#ff5975" },
};

export function ServiceCard({ service }: { service: ServiceItem }) {
  const tag = CATEGORY_TAG[service.category] ?? {
    label: "STUDIO",
    color: "#a974ff",
  };
  const isTopRated = (service.freelancerBadge ?? "").toLowerCase().includes("top");
  const [countryCode, setCountryCode] = useState("US");
  useEffect(() => { setCountryCode(detectCountryFromBrowser()); }, []);
  const priceLabel = formatMoneyFromUsd(service.price, { countryCode, maximumFractionDigits: 0 });
  const ratingNum = Number(service.rating);
  const ratingLabel = Number.isFinite(ratingNum) ? ratingNum.toFixed(1) : "0.0";
  const imageSrc = toWebPUrl(service.image);

  return (
    <Link
      href={`/services/${service.id}`}
      className="wc-service-card group relative bg-[#0f0f0f] rounded-2xl border border-[#262626] hover:border-white/40 transition-all duration-300 flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
    >
      {/* Production image with camera-aperture watermark */}
      <div className="relative h-56 overflow-hidden bg-[#080808]">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={service.title || "Service preview"}
            loading="lazy"
            className="wc-card-img absolute inset-0 w-full h-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f0f] via-transparent to-black/40 pointer-events-none" />

        {/* Aperture watermark — camera/production identity */}
        <Aperture
          className="absolute top-4 right-4 w-10 h-10 text-white/15 group-hover:text-white/30 transition-colors pointer-events-none"
          strokeWidth={1}
        />

        {/* Production tag */}
        <span
          className="absolute top-4 left-4 text-[10px] font-black tracking-[0.14em] px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md border"
          style={{ color: tag.color, borderColor: `${tag.color}55` }}
        >
          {tag.label}
        </span>

        {/* Delivery time badge bottom-left of image */}
        <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-full">
          <Clock className="w-3 h-3" />
          {service.deliveryDays}-day delivery
        </span>
      </div>

      {/* Card body */}
      <div className="p-5 flex-1 flex flex-col gap-3">
        {/* Creator row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-full bg-[#1a1a1a] border border-[#333333] text-[10px] font-black text-white flex items-center justify-center shrink-0">
              {service.freelancerAvatar}
            </span>
            <span className="text-xs font-medium text-[#b3b3b3] truncate">
              {service.freelancerName}
            </span>
          </div>
          {isTopRated && (
            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#30f1c7] shrink-0">
              <CheckCircle2 className="w-3 h-3" />
              TOP
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2 group-hover:text-[#a974ff] transition-colors min-h-[2.6em]">
          {service.title}
        </h3>

        {/* Rating + price footer */}
        <div className="pt-3 border-t border-[#262626] flex items-end justify-between gap-2 mt-auto">
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-white">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {ratingLabel}
              <span className="font-normal text-[#808080]">({service.reviewCount ?? 0})</span>
            </span>
            <span className="text-[10px] text-[#8c8c8c]">{service.category}</span>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-[#8c8c8c] block">From</span>
            <span className="text-lg font-black text-white">{priceLabel}</span>
          </div>
        </div>
      </div>

      {/* Hover arrow indicator */}
      <span className="absolute bottom-5 right-5 w-8 h-8 rounded-full bg-white text-black flex items-center justify-center opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
        <ArrowUpRight className="w-4 h-4" />
      </span>
    </Link>
  );
}