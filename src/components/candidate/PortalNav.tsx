"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/candidate", label: "Dashboard" },
  { href: "/candidate/jobs", label: "Open Positions" },
  { href: "/candidate/profile", label: "Profile & Documents" },
  { href: "/candidate/referrals", label: "My Referrals" },
];

export function PortalNav() {
  const path = usePathname();
  return (
    <nav
      className="hidden md:flex items-center gap-5"
      aria-label="Candidate Portal Navigation"
    >
      {LINKS.map((l) =>
        (l.href === "/candidate" ? path === l.href : path.startsWith(l.href)) ? (
          <Link
            key={l.href}
            href={l.href}
            aria-current="page"
            className="font-label text-label-md text-on-surface border-b-2 border-accent pb-1"
          >
            {l.label}
          </Link>
        ) : (
          <Link
            key={l.href}
            href={l.href}
            className="font-label text-label-md text-on-surface-variant hover:text-on-surface"
          >
            {l.label}
          </Link>
        ),
      )}
    </nav>
  );
}
