"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inbox, Images, UserRound, Wrench } from "lucide-react";

const LINKS = [
  { href: "/dashboard/freelancer", label: "Overview", icon: null },
  { href: "/dashboard/freelancer/profile", label: "Profile", icon: UserRound },
  { href: "/dashboard/freelancer/showcase", label: "Showcase", icon: Images },
  { href: "/dashboard/freelancer/services", label: "Services", icon: Wrench },
  { href: "/dashboard/freelancer/leads", label: "Leads", icon: Inbox },
] as const;

export function CreatorWorkspaceNav() {
  const pathname = usePathname();

  return (
    <div className="border-y border-[#262626] bg-[#080808]">
      <nav
        aria-label="Creator workspace"
        className="wc-container flex items-center gap-1 overflow-x-auto py-3"
      >
        {LINKS.map((link) => {
          const active = link.href === "/dashboard/freelancer"
            ? pathname === link.href
            : pathname.startsWith(link.href);
          const Icon = link.icon;

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-white text-black"
                  : "border border-[#262626] text-[#b3b3b3] hover:border-white/30 hover:text-white"
              }`}
            >
              {Icon ? <Icon className="w-3.5 h-3.5" /> : null}
              {link.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
