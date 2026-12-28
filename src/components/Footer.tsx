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
    <footer className="bg-black text-white mt-auto">
      <div className="wc-container pt-16 pb-10">
        <div className="mb-14 border-b border-[#262626] pb-12">
          <p className="text-[clamp(2.75rem,7vw,5rem)] font-black leading-none tracking-[-0.06em] text-white">
            wellcraft<span className="text-[#a974ff]">.</span>
          </p>
          <p className="mt-4 text-sm text-[#8c8c8c]">
            Creative production, without the chaos.
          </p>
        </div>

        {/* Desktop 4-column layout */}
        <div className="hidden lg:grid grid-cols-4 gap-8 pb-16">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-base font-medium text-white mb-6">{col.title}</h2>
              <ul className="space-y-6 text-base text-[#808080]">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      prefetch={link.href.startsWith("/dashboard/") || link.href.startsWith("/messages") ? false : undefined}
                      className="hover:text-[#f2f2f2] transition-colors focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black"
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
        <div className="lg:hidden divide-y divide-[#262626] border-t border-b border-[#262626] mb-10">
          {FOOTER_COLUMNS.map((col) => {
            const isOpen = openSection === col.title;
            return (
              <div key={col.title}>
                <button
                  type="button"
                  onClick={() => setOpenSection(isOpen ? null : col.title)}
                  aria-expanded={isOpen}
                  className="w-full py-5 flex items-center justify-between text-lg font-medium text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black"
                >
                  <span>{col.title}</span>
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${
                      isOpen ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>
                {isOpen && (
                  <ul className="space-y-4 pb-6 text-base text-[#808080]">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          prefetch={link.href.startsWith("/dashboard/") || link.href.startsWith("/messages") ? false : undefined}
                          className="hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black"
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
        <div className="border-t border-[#262626] pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#808080]">
          <div className="flex items-center gap-3">
            <Aperture className="w-5 h-5 text-white shrink-0" />
            <span>© {new Date().getFullYear()} WellCraft Production Network.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs uppercase tracking-widest text-[#8c8c8c]">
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
