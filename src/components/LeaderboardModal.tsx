"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, MessageSquare, Star, X } from "lucide-react";
import type { Freelancer } from "@/types";

const EXIT_MS = 210;

function cleanCreatorName(raw?: string | null): string {
  const name = (raw || "").trim();
  if (!name) return "WellCraft Creator";
  // Never expose raw email addresses in public home/leaderboard surfaces.
  return name.includes("@") ? name.split("@")[0] || "Creator" : name;
}

function realLocation(raw?: string | null): string {
  const loc = (raw || "").trim();
  return loc && loc.toLowerCase() !== "location not set" ? loc : "";
}

function primarySpecialty(creator: Freelancer): string {
  if (Array.isArray(creator.skills) && creator.skills.length > 0 && creator.skills[0]?.trim()) {
    return creator.skills[0].trim();
  }
  return (creator.category || "").trim();
}

function ratingInfo(creator: Freelancer) {
  const score = Number(creator.rating);
  const count = Number(creator.reviewCount ?? 0);
  const hasReal = count > 0 && Number.isFinite(score) && score > 0;
  return { hasReal, score, count };
}

function Avatar({
  creator,
  name,
  sizeClass,
  ringClass = "",
  fallbackClass = "",
}: {
  creator: Freelancer;
  name: string;
  sizeClass: string;
  ringClass?: string;
  fallbackClass?: string;
}) {
  const [broken, setBroken] = useState(false);

  if (creator.avatarUrl && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={creator.avatarUrl}
        alt={name}
        loading="lazy"
        decoding="async"
        onError={() => setBroken(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 bg-[var(--elevated)] ${ringClass}`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} rounded-full shrink-0 flex items-center justify-center font-semibold tracking-wide select-none ${fallbackClass}`}
    >
      {creator.initials}
    </span>
  );
}

function MessageAction({
  creatorId,
  name,
  onClose,
}: {
  creatorId: string;
  name: string;
  onClose: () => void;
}) {
  return (
    <span className="relative group/msg inline-flex">
      <Link
        href={`/messages?start_creator=${creatorId}`}
        prefetch={false}
        onClick={onClose}
        aria-label={`Message ${name}`}
        className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[var(--subtle)] hover:text-[var(--fg)] hover:bg-[var(--elevated)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <MessageSquare className="w-[15px] h-[15px]" />
      </Link>
      <span
        role="tooltip"
        className="pointer-events-none hidden sm:block absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#18181b] dark:bg-[#f4f4f5] px-2 py-1 text-[10px] font-medium text-white dark:text-[#111113] opacity-0 translate-y-1 transition-all duration-150 group-hover/msg:opacity-100 group-hover/msg:translate-y-0 group-focus-within/msg:opacity-100 group-focus-within/msg:translate-y-0 shadow-sm z-20"
      >
        Message
      </span>
    </span>
  );
}

export function LeaderboardModal({
  open,
  creators,
  onClose,
}: {
  open: boolean;
  creators: Freelancer[];
  onClose: () => void;
}) {
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalRoot(document.body);
  }, []);

  useEffect(() => {
    if (open) {
      setRendered(true);
      const raf = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRendered(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!rendered) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [rendered, onClose]);

  if (!rendered || !portalRoot || creators.length === 0) return null;

  const leader = creators[0];
  const podiumRest = creators.slice(1, 3);
  const remaining = creators.slice(3);

  const leaderName = cleanCreatorName(leader.name);
  const leaderSpecialty = primarySpecialty(leader);
  const leaderLocation = realLocation(leader.location);
  const leaderRating = ratingInfo(leader);
  const leaderOrders = Number(leader.completedOrders ?? 0);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wc-leaderboard-title"
      aria-describedby="wc-leaderboard-subtitle"
      onClick={onClose}
      className={`wc-lb-backdrop fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-5 ${
        visible ? "is-open" : ""
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`wc-lb-panel w-full sm:max-w-[780px] h-[100dvh] sm:h-auto sm:max-h-[86vh] lg:max-h-[min(86vh,570px)] flex flex-col sm:rounded-3xl bg-[#fafaf8] dark:bg-[#101013] border-0 sm:border sm:border-[var(--border)] overflow-hidden shadow-[0_32px_90px_-24px_rgba(0,0,0,0.45)] dark:shadow-[0_32px_90px_-20px_rgba(0,0,0,0.88)] ${
          visible ? "is-open" : ""
        }`}
      >
        {/* Fixed Editorial Header */}
        <header className="shrink-0 px-4 sm:px-7 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-7 pb-4 sm:pb-5 border-b border-[var(--border)]/80 bg-[#fafaf8] dark:bg-[#101013]">
          {/* Mobile top back/close bar */}
          <div className="flex sm:hidden items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border)]/70">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to home"
              className="inline-flex items-center gap-1.5 -ml-1.5 px-2 py-1.5 rounded-full text-xs font-semibold text-[var(--fg)] hover:bg-[var(--elevated)] active:bg-[var(--elevated)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close creator leaderboard"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--elevated)] text-[var(--fg)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">
                  Creator Leaderboard
                </p>
                <span className="inline-flex items-center rounded-full bg-[var(--elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted)] tabular-nums">
                  {creators.length} {creators.length === 1 ? "creator" : "creators"}
                </span>
              </div>
              <h2
                id="wc-leaderboard-title"
                className="mt-2 text-[26px] sm:text-[32px] font-black tracking-[-0.035em] leading-[1.05] text-[var(--fg)]"
              >
                The Creative Elite.
              </h2>
              <p
                id="wc-leaderboard-subtitle"
                className="mt-1.5 text-[13px] text-[var(--subtle)] leading-snug"
              >
                Discover the creators setting the standard. Ranked by completed work and verified reviews.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 pt-0.5">
              <Link
                href="/explore?view=creators"
                onClick={onClose}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[var(--fg)] bg-[var(--elevated)] hover:bg-[var(--border)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Browse all
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--subtle)]" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close creator leaderboard"
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-[var(--subtle)] hover:text-[var(--fg)] hover:bg-[var(--elevated)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <X className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Rankings Body */}
        <div
          data-lenis-prevent
          className="wc-lb-scroll flex-1 overflow-y-auto px-5 sm:px-7 py-5 sm:py-6 space-y-6"
        >
          {/* Top 3 Podium */}
          <section aria-label="Top three creators" className="space-y-3">
            {/* Rank #1 Spotlight */}
            <article className="group/item relative rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#fdf8ec] via-[#ffffff] to-[#fafaf8] dark:from-[#1d1912] dark:via-[#141417] dark:to-[#101013] border border-[#d6b25e]/40 dark:border-[#d6b25e]/30 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#c99b32]/65 hover:shadow-[0_14px_34px_-22px_rgba(180,130,30,0.4)]">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="relative shrink-0">
                    <Avatar
                      creator={leader}
                      name={leaderName}
                      sizeClass="w-14 h-14 sm:w-16 sm:h-16 text-base"
                      ringClass="ring-2 ring-[#cfa23b]/65 ring-offset-2 ring-offset-[#fafaf8] dark:ring-offset-[#141417]"
                      fallbackClass="bg-[#f7edd2] dark:bg-[#2a2214] text-[#946b14] dark:text-[#e6c46d] ring-2 ring-[#cfa23b]/45"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#a67c1f] dark:text-[#e0ba5e] tabular-nums transition-transform duration-200 group-hover/item:translate-x-0.5">
                        #01 Leading
                      </span>
                      {!leaderRating.hasReal && (
                        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                          New
                        </span>
                      )}
                    </div>

                    <h3 className="mt-0.5 text-lg sm:text-[21px] font-bold tracking-[-0.02em] text-[var(--fg)] truncate">
                      <Link
                        href={`/freelancers/${leader.id}`}
                        onClick={onClose}
                        className="hover:text-[var(--accent)] transition-colors focus-visible:outline-none focus-visible:underline"
                      >
                        {leaderName}
                      </Link>
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--subtle)]">
                      {leaderSpecialty && (
                        <span className="font-medium text-[var(--muted)]">{leaderSpecialty}</span>
                      )}
                      {leaderLocation && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {leaderLocation}
                        </span>
                      )}
                      {leaderRating.hasReal && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--fg)] tabular-nums">
                          <Star className="w-3 h-3 fill-[#d4a02c] text-[#d4a02c]" />
                          {leaderRating.score.toFixed(1)}
                          <span className="font-normal text-[var(--subtle)]">
                            ({leaderRating.count})
                          </span>
                        </span>
                      )}
                      <span className="tabular-nums">
                        {leaderOrders} {leaderOrders === 1 ? "order" : "orders"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:shrink-0 pl-[72px] sm:pl-0">
                  <Link
                    href={`/freelancers/${leader.id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--fg)] text-[var(--fg-inverse)] px-4 py-2 text-xs font-semibold hover:opacity-88 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    View profile
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover/item:translate-x-0.5" />
                  </Link>
                  <MessageAction creatorId={leader.id} name={leaderName} onClose={onClose} />
                </div>
              </div>
            </article>

            {/* Rank #2 & #3 Duo */}
            {podiumRest.length > 0 && (
              <div className={`grid grid-cols-1 ${podiumRest.length > 1 ? "sm:grid-cols-2" : ""} gap-3`}>
                {podiumRest.map((creator, i) => {
                  const isSecond = i === 0;
                  const name = cleanCreatorName(creator.name);
                  const specialty = primarySpecialty(creator);
                  const location = realLocation(creator.location);
                  const rating = ratingInfo(creator);
                  const orders = Number(creator.completedOrders ?? 0);

                  return (
                    <article
                      key={creator.id}
                      className={`group/item rounded-2xl p-4 flex flex-col gap-3.5 bg-white dark:bg-[#141418] border transition-all duration-200 hover:-translate-y-0.5 ${
                        isSecond
                          ? "border-slate-300/75 dark:border-slate-600/45 hover:border-slate-400 dark:hover:border-slate-500"
                          : "border-[#c98f61]/45 dark:border-[#c98f61]/30 hover:border-[#b97744]/65"
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <Avatar
                          creator={creator}
                          name={name}
                          sizeClass="w-12 h-12 text-xs"
                          ringClass={
                            isSecond
                              ? "ring-[1.5px] ring-slate-400/60 ring-offset-2 ring-offset-white dark:ring-offset-[#141418]"
                              : "ring-[1.5px] ring-[#b87b4b]/60 ring-offset-2 ring-offset-white dark:ring-offset-[#141418]"
                          }
                          fallbackClass={
                            isSecond
                              ? "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 ring-1 ring-slate-300/70 dark:ring-slate-600/50"
                              : "bg-[#f6ece4] dark:bg-[#241a13] text-[#9b5e31] dark:text-[#dfb089] ring-1 ring-[#c98f61]/45"
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10.5px] font-bold tracking-[0.14em] uppercase tabular-nums transition-transform duration-200 group-hover/item:translate-x-0.5 ${
                                isSecond
                                  ? "text-slate-500 dark:text-slate-400"
                                  : "text-[#a46334] dark:text-[#d8a175]"
                              }`}
                            >
                              {isSecond ? "#02 Runner-up" : "#03 Podium"}
                            </span>
                            {rating.hasReal ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fg)] tabular-nums shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {rating.score.toFixed(1)}
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)] shrink-0">
                                New
                              </span>
                            )}
                          </div>
                          <h3 className="mt-0.5 text-[15px] font-bold tracking-[-0.015em] text-[var(--fg)] truncate">
                            <Link
                              href={`/freelancers/${creator.id}`}
                              onClick={onClose}
                              className="hover:text-[var(--accent)] transition-colors focus-visible:outline-none focus-visible:underline"
                            >
                              {name}
                            </Link>
                          </h3>
                          {(specialty || location) && (
                            <p className="mt-0.5 text-xs text-[var(--subtle)] truncate">
                              {[specialty, location].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-auto pt-2.5 border-t border-[var(--border)]/70 flex items-center justify-between gap-2">
                        <span className="text-[11.5px] text-[var(--subtle)] tabular-nums">
                          {orders} {orders === 1 ? "order" : "orders"}
                          {rating.hasReal ? ` · ${rating.count} ${rating.count === 1 ? "review" : "reviews"}` : ""}
                        </span>
                        <div className="flex items-center gap-1">
                          <Link
                            href={`/freelancers/${creator.id}`}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--elevated)] hover:text-[var(--accent)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                          >
                            Profile
                            <ArrowUpRight className="w-3 h-3 opacity-60 transition-transform duration-150 group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5" />
                          </Link>
                          <MessageAction creatorId={creator.id} name={name} onClose={onClose} />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Remaining Creators — clean editorial list */}
          {remaining.length > 0 && (
            <section aria-label="More ranked creators">
              <div className="flex items-center justify-between px-1 mb-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--subtle)]">
                  Rising roster
                </p>
                <p className="text-[11px] text-[var(--subtle)] tabular-nums">
                  {remaining.length} more
                </p>
              </div>

              <ol className="divide-y divide-[var(--border)]/75">
                {remaining.map((creator, i) => {
                  const rank = i + 4;
                  const name = cleanCreatorName(creator.name);
                  const specialty = primarySpecialty(creator);
                  const location = realLocation(creator.location);
                  const meta = [specialty, location].filter(Boolean).join(" · ");
                  const rating = ratingInfo(creator);
                  const orders = Number(creator.completedOrders ?? 0);

                  return (
                    <li
                      key={creator.id}
                      className="group/row flex items-center gap-3 sm:gap-4 px-2 sm:px-3 py-3 -mx-2 sm:-mx-3 rounded-xl hover:bg-[var(--elevated)]/80 transition-colors duration-150"
                    >
                      <span className="w-6 text-xs font-semibold tabular-nums text-[var(--subtle)] group-hover/row:text-[var(--accent)] group-hover/row:translate-x-0.5 transition-all duration-150 shrink-0">
                        {String(rank).padStart(2, "0")}
                      </span>

                      <Link
                        href={`/freelancers/${creator.id}`}
                        onClick={onClose}
                        className="flex items-center gap-3 min-w-0 flex-1 focus-visible:outline-none focus-visible:underline"
                      >
                        <Avatar
                          creator={creator}
                          name={name}
                          sizeClass="w-9 h-9 text-[11px]"
                          ringClass="ring-1 ring-[var(--border)]"
                          fallbackClass="bg-[var(--elevated)] text-[var(--muted)] ring-1 ring-[var(--border)]"
                        />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[var(--fg)] truncate group-hover/row:text-[var(--accent)] transition-colors duration-150">
                            {name}
                          </p>
                          {meta && (
                            <p className="text-[11.5px] text-[var(--subtle)] truncate">
                              {meta}
                            </p>
                          )}
                        </div>
                      </Link>

                      <div className="hidden sm:flex items-center gap-3 shrink-0">
                        <span className="text-[11.5px] text-[var(--subtle)] tabular-nums min-w-[54px] text-right">
                          {orders > 0 ? `${orders} ${orders === 1 ? "order" : "orders"}` : "—"}
                        </span>
                        <div className="min-w-[56px] flex justify-end">
                          {rating.hasReal ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fg)] tabular-nums">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {rating.score.toFixed(1)}
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                              New
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {!rating.hasReal && (
                          <span className="sm:hidden text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)] mr-1.5">
                            New
                          </span>
                        )}
                        {rating.hasReal && (
                          <span className="sm:hidden inline-flex items-center gap-0.5 text-[11px] font-semibold text-[var(--fg)] tabular-nums mr-1.5">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {rating.score.toFixed(1)}
                          </span>
                        )}
                        <Link
                          href={`/freelancers/${creator.id}`}
                          onClick={onClose}
                          className="hidden sm:inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                        >
                          Profile
                          <ArrowUpRight className="w-3 h-3 opacity-55 transition-transform duration-150 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5" />
                        </Link>
                        <MessageAction creatorId={creator.id} name={name} onClose={onClose} />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>

        {/* Mobile Browse All footer */}
        <footer className="sm:hidden shrink-0 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[var(--border)] bg-[#fafaf8] dark:bg-[#101013]">
          <Link
            href="/explore?view=creators"
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--fg)] text-[var(--fg-inverse)] py-2.5 text-xs font-semibold"
          >
            Browse all creators
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </footer>
      </div>
    </div>,
    portalRoot
  );
}
