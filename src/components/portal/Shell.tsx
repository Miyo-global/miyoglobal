import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/(portal)/actions";
import { NavLinks, MobileNav, type NavItem } from "./NavLinks";

/** Sidebar on wide screens, a menu on small ones. */
export function Shell({ area, person, detail, nav, children }: { area: string; person: string; detail: string; nav: NavItem[]; children: ReactNode }) {
  const account = (
    <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
      <div className="min-w-0">
        <p className="truncate font-label text-label-lg text-on-surface">{person}</p>
        <p className="truncate font-body text-body-sm text-on-surface-variant">{detail}</p>
      </div>
      <form action={signOutAction}>
        <button className="min-h-11 font-label text-label-md text-on-surface-variant underline underline-offset-4 hover:text-on-surface">Log out</button>
      </form>
    </div>
  );
  const logo = (
    <Link href="/" className="flex items-center gap-3" aria-label="MIYO Global home">
      <Image src="/images/logo-web.png" alt="" width={74} height={40} priority className="h-9 w-auto" />
      <span className="font-headline text-title-md text-on-surface">{area}</span>
    </Link>
  );
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-DEFAULT focus:bg-accent focus:px-4 focus:py-2 font-label text-label-md text-on-accent">
        Skip to content
      </a>
      <aside className="hidden lg:flex sticky top-0 h-screen flex-col gap-6 overflow-y-auto border-r border-outline-variant bg-surface-container-low p-5">
        {logo}
        <NavLinks items={nav} label={area} />
        <div className="mt-auto">{account}</div>
      </aside>
      <div className="min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-outline-variant bg-surface px-4">
          {logo}
          <MobileNav items={nav} label={area}>
            {account}
          </MobileNav>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-6 focus:outline-none sm:px-6 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
