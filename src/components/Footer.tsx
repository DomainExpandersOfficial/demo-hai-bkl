"use client";

import Link from "next/link";
import { useState } from "react";
import { Aperture, ChevronDown } from "lucide-react";

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "For Creators", href: "/dashboard/freelancer" },
      { label: "Production Solutions", href: "/explore" },
      { label: "Crew Management", href: "/dashboard/client" },
      { label: "WellCraft Select", href: "/explore?view=showcase" },
    ],
  },
  {
    title: "Specialties",
    links: [
      { label: "Reel Editing", href: "/explore?category=Reel+Editing" },
      { label: "4K Video Recording", href: "/explore?category=Video+Recording" },
      { label: "Photo Retouching", href: "/explore?category=Photo+Editing" },
      { label: "Color Grading", href: "/explore?category=Color+Grading" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Explore Talent", href: "/explore" },
      { label: "Messages", href: "/messages" },
      { label: "Sign up", href: "/auth" },
      { label: "Client Hub", href: "/dashboard/client" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Booking Guide", href: "/explore" },
      { label: "WebP & WebM Spec", href: "/explore" },
      { label: "Privacy", href: "/auth" },
      { label: "Terms", href: "/auth" },
    ],
  },
];

export function Footer() {
  const [openSection, setOpenSection] = useState<string | null>(null);

  return (
    <footer className="bg-[var(--bg)] text-[var(--fg)] mt-auto border-t border-[var(--border)]">
      <div className="wc-container pt-16 pb-10">
        <div className="mb-14 border-b border-[var(--border)] pb-12">
          <p className="text-[clamp(2.75rem,7vw,5rem)] font-black leading-none tracking-[-0.06em] text-[var(--fg)]">
            wellcraft<span className="text-[var(--accent)]">.</span>
          </p>
          <p className="mt-4 text-sm text-[var(--subtle)] max-w-md">
            Creative production, without the chaos. Book trusted creators with clarity and confidence.
          </p>
        </div>

        {/* Desktop 4-column layout */}
        <div className="hidden lg:grid grid-cols-4 gap-8 pb-16">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-base font-medium text-[var(--fg)] mb-6">{col.title}</h2>
              <ul className="space-y-4 text-[15px] text-[var(--subtle)]">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      prefetch={link.href.startsWith("/dashboard/") || link.href.startsWith("/messages") ? false : undefined}
                      className="hover:text-[var(--fg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] rounded-sm"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Mobile collapsible accordions */}
        <div className="lg:hidden divide-y divide-[var(--border)] border-t border-b border-[var(--border)] mb-10">
          {FOOTER_COLUMNS.map((col) => {
            const isOpen = openSection === col.title;
            return (
              <div key={col.title}>
                <button
                  type="button"
                  onClick={() => setOpenSection(isOpen ? null : col.title)}
                  aria-expanded={isOpen}
                  className="w-full py-5 flex items-center justify-between text-lg font-medium text-[var(--fg)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] rounded-sm"
                >
                  <span>{col.title}</span>
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${
                      isOpen ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>
                {isOpen && (
                  <ul className="space-y-4 pb-6 text-base text-[var(--subtle)]">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          prefetch={link.href.startsWith("/dashboard/") || link.href.startsWith("/messages") ? false : undefined}
                          className="hover:text-[var(--fg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] rounded-sm"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom row matching Glimmer */}
        <div className="border-t border-[var(--border)] pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[var(--subtle)]">
          <div className="flex items-center gap-3">
            <Aperture className="w-5 h-5 text-[var(--fg)] shrink-0" />
            <span>© {new Date().getFullYear()} WellCraft Production Network.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs uppercase tracking-widest text-[var(--subtle)]">
            <span>Mumbai</span>
            <span>Delhi NCR</span>
            <span>Bengaluru</span>
            <span>Pune</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
