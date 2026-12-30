"use client";

import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { useEffect, useState } from "react";
import type { ServiceItem } from "@/types";
import { toWebPUrl } from "@/lib/media";
import { detectCountryFromBrowser, formatMoneyFromUsd } from "@/lib/format";

export function ServiceCard({
  service,
  countryCode: countryCodeProp,
}: {
  service: ServiceItem;
  countryCode?: string;
}) {
  const [detectedCountry, setDetectedCountry] = useState("US");
  const [brokenImage, setBrokenImage] = useState("");
  const [brokenAvatar, setBrokenAvatar] = useState("");

  useEffect(() => {
    if (!countryCodeProp) {
      setDetectedCountry(detectCountryFromBrowser());
    }
  }, [countryCodeProp]);

  const countryCode = countryCodeProp || detectedCountry;
  const priceLabel = formatMoneyFromUsd(service.price, {
    countryCode,
    maximumFractionDigits: 0,
  });

  const ratingNum = Number(service.rating);
  const reviewCount = Number(service.reviewCount ?? 0);
  const hasRealRating = reviewCount > 0 && Number.isFinite(ratingNum) && ratingNum > 0;
  const imageSrc = toWebPUrl(service.image);
  const avatarSrc = service.freelancerAvatarUrl ? toWebPUrl(service.freelancerAvatarUrl) : "";

  return (
    <article className="wc-service-card group relative flex flex-col h-full min-w-0 rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[var(--accent-border)] hover:shadow-[var(--shadow-card-hover)] focus-within:border-[var(--accent)]/70 focus-within:shadow-[var(--shadow-card-hover)]">
      {/* Large 16:10 cover image (~60% of card height) */}
      <div className="wc-dark-stage relative aspect-[16/10] w-full overflow-hidden bg-[var(--elevated)] shrink-0">
        {imageSrc && brokenImage !== imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt={service.title || "Service cover"}
            loading="lazy"
            decoding="async"
            onError={() => setBrokenImage(imageSrc)}
            className="wc-card-img absolute inset-0 w-full h-full object-cover"
          />
        ) : null}

        {/* Subtle bottom scrim only for clean edge separation */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent"
        />

        {/* Single minimal category pill */}
        {service.category && (
          <span className="pointer-events-none absolute top-3 left-3 max-w-[65%] truncate rounded-full bg-black/55 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[10px] font-medium tracking-[0.06em] uppercase text-white">
            {service.category}
          </span>
        )}

        {/* Subtle hover view cue — never obstructs title or price */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/92 backdrop-blur-md border border-black/10 px-2.5 py-1 text-[10px] font-semibold text-[#111] opacity-0 -translate-y-0.5 transition-all duration-200 ease-out group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 shadow-sm"
        >
          View
          <ArrowUpRight className="w-3 h-3" />
        </span>
      </div>

      {/* Minimal card body */}
      <div className="flex flex-1 flex-col p-4 gap-3.5 min-w-0">
        {/* Title (max 2 lines) — stretched link makes entire card clickable without invalid nested anchors */}
        <h3 className="text-[15px] font-semibold leading-[1.35] tracking-[-0.01em] text-[var(--fg)] line-clamp-2 min-h-[2.7em] transition-colors duration-200 group-hover:text-[var(--accent)]">
          <Link
            href={`/services/${service.id}`}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[#a974ff] focus-visible:after:rounded-2xl"
          >
            {service.title}
          </Link>
        </h3>

        {/* Creator row — sits above stretched link so clicking opens creator profile directly */}
        <div className="flex items-center min-w-0">
          <Link
            href={`/freelancers/${service.freelancerId}`}
            onClick={(event) => event.stopPropagation()}
                        className="relative z-10 inline-flex items-center gap-2 min-w-0 max-w-full rounded-full pr-1.5 -ml-0.5 py-0.5 text-[var(--subtle)] hover:text-[var(--fg)] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff]"
          >
            {avatarSrc && brokenAvatar !== avatarSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarSrc}
                alt={service.freelancerName}
                loading="lazy"
                onError={() => setBrokenAvatar(avatarSrc)}
                                className="w-6 h-6 rounded-full object-cover ring-1 ring-[var(--border)] shrink-0 bg-[var(--elevated)]"
              />
            ) : (
              <span className="w-6 h-6 rounded-full bg-[var(--elevated)] ring-1 ring-[var(--border)] text-[10px] font-semibold text-[var(--fg)] flex items-center justify-center shrink-0">
                {service.freelancerAvatar}
              </span>
            )}
            <span className="text-xs font-medium truncate">{service.freelancerName}</span>
          </Link>
        </div>

        {/* Footer: starting price + genuine rating only */}
        <div className="mt-auto pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
          <p className="text-[13px] text-[var(--subtle)] whitespace-nowrap">
            From{" "}
            <span className="text-[15px] font-semibold text-[var(--fg)] tabular-nums tracking-[-0.01em]">
              {priceLabel}
            </span>
          </p>

          {hasRealRating && (
            <span
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg)] tabular-nums shrink-0"
              aria-label={`Rated ${ratingNum.toFixed(1)} out of 5`}
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {ratingNum.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
