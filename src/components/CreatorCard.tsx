"use client";

import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { useState } from "react";
import type { Freelancer } from "@/types";
import { toWebPUrl } from "@/lib/media";

const NEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export function CreatorCard({
  creator,
  nowMs,
  activeSkill,
  onSkillClick,
}: {
  creator: Freelancer;
  nowMs: number;
  activeSkill?: string;
  onSkillClick?: (skill: string) => void;
}) {
  const [brokenAvatar, setBrokenAvatar] = useState("");

  const avatarSrc = creator.avatarUrl ? toWebPUrl(creator.avatarUrl) : "";
  const rawDesignation = (creator.category || creator.role || "").trim();
  const designation =
    rawDesignation && rawDesignation.toLowerCase() !== "wellcraft creator"
      ? rawDesignation
      : "";

  const rawLocation = (creator.location || "").trim();
  const location =
    rawLocation && rawLocation.toLowerCase() !== "location not set"
      ? rawLocation
      : "";

  const ratingNum = Number(creator.rating);
  const reviewCount = Number(creator.reviewCount ?? 0);
  const hasRealRating =
    reviewCount > 0 && Number.isFinite(ratingNum) && ratingNum > 0;

  const createdAtMs = creator.createdAt ? new Date(creator.createdAt).getTime() : 0;
  const isNew =
    nowMs > 0 &&
    Number.isFinite(createdAtMs) &&
    createdAtMs > 0 &&
    nowMs - createdAtMs <= NEW_WINDOW_MS;

  const skills = Array.isArray(creator.skills)
    ? creator.skills.filter((s) => Boolean(s?.trim())).slice(0, 3)
    : [];

  return (
    <article className="group relative flex flex-col h-full min-h-[192px] min-w-0 rounded-2xl bg-[#111113] border border-white/[0.08] p-[18px] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#a974ff]/45 hover:shadow-[0_16px_36px_-18px_rgba(0,0,0,0.95)] focus-within:border-[#a974ff]/70">
      {/* Top row: 48px avatar + name + designation + optional New badge */}
      <div className="flex items-start gap-3 min-w-0">
        <div className="shrink-0">
          {avatarSrc && brokenAvatar !== avatarSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarSrc}
              alt={creator.name}
              loading="lazy"
              decoding="async"
              onError={() => setBrokenAvatar(avatarSrc)}
              className="w-12 h-12 rounded-full object-cover ring-1 ring-white/15 bg-[#1a1a1d] transition-all duration-200 group-hover:scale-[1.04] group-hover:ring-[#a974ff]/55"
            />
          ) : (
            <span className="w-12 h-12 rounded-full bg-gradient-to-br from-[#efe8ff] to-[#e4daff] dark:from-[#23194d] dark:to-[#141122] text-[#6d28d9] dark:text-[#d2b8ff] flex items-center justify-center text-sm font-bold tracking-wide ring-1 ring-[#a974ff]/25 transition-all duration-200 group-hover:scale-[1.04] group-hover:ring-[#a974ff]/60">
              {creator.initials}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-white truncate transition-colors duration-200 group-hover:text-[#d6c0ff]">
              <Link
                href={`/freelancers/${creator.id}`}
                className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[#a974ff] focus-visible:after:rounded-2xl"
              >
                {creator.name}
              </Link>
            </h3>
            {isNew && (
              <span className="shrink-0 rounded-full border border-[#a974ff]/35 bg-[#a974ff]/12 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em] text-[#cbb0ff]">
                New
              </span>
            )}
          </div>
          {designation && (
            <p className="text-xs text-[#9a9aa2] truncate mt-0.5">{designation}</p>
          )}
        </div>
      </div>

      {/* Middle: location + genuine rating + up to 3 skill tags (only real data) */}
      {(location || hasRealRating || skills.length > 0) && (
        <div className="mt-3.5 space-y-2.5 min-w-0">
          {(location || hasRealRating) && (
            <div className="flex items-center justify-between gap-2 text-xs text-[#8f8f98] min-w-0">
              {location ? (
                <span className="inline-flex items-center gap-1 min-w-0 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-[#6e6e78]" />
                  <span className="truncate">{location}</span>
                </span>
              ) : (
                <span />
              )}
              {hasRealRating && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium text-white tabular-nums shrink-0"
                  aria-label={`Rated ${ratingNum.toFixed(1)} out of 5`}
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {ratingNum.toFixed(1)}
                </span>
              )}
            </div>
          )}

          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 min-w-0">
              {skills.map((skill) => {
                const isActive = activeSkill === skill;
                return onSkillClick ? (
                  <button
                    key={skill}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSkillClick(skill);
                    }}
                    className={`relative z-10 max-w-full truncate rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] ${
                      isActive
                        ? "border-[#a974ff] bg-[#a974ff]/15 text-[#decaff]"
                        : "border-white/[0.1] bg-transparent text-[#b4b4bc] hover:border-[#a974ff]/50 hover:text-white"
                    }`}
                  >
                    {skill}
                  </button>
                ) : (
                  <span
                    key={skill}
                    className="max-w-full truncate rounded-full border border-white/[0.1] px-2.5 py-0.5 text-[11px] font-medium text-[#b4b4bc]"
                  >
                    {skill}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Bottom: View Profile cue + independent Message action */}
      <div className="mt-auto pt-3.5 border-t border-[var(--border)] flex items-center justify-between gap-2">
        <span
          aria-hidden="true"
          className="text-xs font-semibold text-[var(--accent)] transition-colors duration-200 group-hover:opacity-80 whitespace-nowrap"
        >
          View Profile →
        </span>
        <Link
          href={`/messages?start_creator=${creator.id}`}
          prefetch={false}
          onClick={(event) => event.stopPropagation()}
          className="relative z-10 inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface)] hover:border-[var(--border-strong)] hover:text-[var(--fg)] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] whitespace-nowrap"
        >
          Message
        </Link>
      </div>
    </article>
  );
}
