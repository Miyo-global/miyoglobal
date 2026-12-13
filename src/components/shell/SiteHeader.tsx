"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Icon";
import { isActive, NAV, NAV_PORTAL } from "./nav";

/** `portal` (staging with the candidate portal on) switches to the careers nav and adds Candidate Login. */
const noop = () => () => {};
/** The proxy mirrors the httpOnly session cookie into a readable "mg_signed_in" hint, so static pages can show "My Account". */
const useSignedIn = () =>
  useSyncExternalStore(
    noop,
    () => /(?:^|;\s*)mg_signed_in=1/.test(document.cookie),
    () => false,
  );

export function SiteHeader({ portal = false }: { portal?: boolean }) {
  const nav = portal ? NAV_PORTAL : NAV;
  const signedIn = useSignedIn() && portal;
  const account = signedIn
    ? { href: "/candidate", label: "My Account" }
    : { href: "/candidate/login", label: "Candidate Login" };
  const path = usePathname() ?? "/";
  // The drawer remembers the path it was opened on, so navigating closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
        <Link
          href="/"
          className="flex items-center shrink-0"
          aria-label="MIYO Global, home"
        >
          <Image
            src="/images/logo-web.png"
            alt="MIYO Global"
            width={89}
            height={48}
            priority
            className="h-10 w-auto"
          />
        </Link>

        <nav
          className={`hidden lg:flex items-center ${portal ? "gap-6" : "gap-7"}`}
          aria-label="Primary"
        >
          {nav.map((n) =>
            isActive(n.href, path) ? (
              <Link
                key={n.href}
                href={n.href}
                aria-current="page"
                className="font-label text-label-md text-on-surface border-b-2 border-accent pb-1"
              >
                {n.label}
              </Link>
            ) : (
              <Link
                key={n.href}
                href={n.href}
                className="font-label text-label-md text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
              >
                {n.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-3">
          {portal && (
            <Link
              href={account.href}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-md transition-colors duration-state-change hover:bg-surface-container-low"
            >
              {account.label}
            </Link>
          )}
          <Link
            href="/contact"
            data-event="cta_lets_talk"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-accent text-on-accent font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90"
          >
            Let&apos;s Talk
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpenOn(open ? null : path)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT border border-outline-variant bg-surface text-on-surface"
          >
            <Icon name={open ? "close" : "menu"} className="size-6" />
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!open}
        className="lg:hidden border-t border-outline-variant bg-surface px-6 py-4"
      >
        <nav className="flex flex-col gap-3" aria-label="Mobile">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href, path) ? "page" : undefined}
              className={`font-label py-1.5 ${isActive(n.href, path) ? "text-label-lg text-on-surface" : "text-label-md text-on-surface-variant"}`}
            >
              {n.label}
            </Link>
          ))}
          {portal && (
            <Link
              href={account.href}
              aria-current={isActive("/candidate", path) ? "page" : undefined}
              className={`font-label py-1.5 ${isActive("/candidate", path) ? "text-label-lg text-on-surface" : "text-label-md text-on-surface-variant"}`}
            >
              {account.label}
            </Link>
          )}
          <Link
            href="/contact"
            className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-accent text-on-accent font-label text-label-lg"
          >
            Let&apos;s Talk
          </Link>
        </nav>
      </div>
    </header>
  );
}
