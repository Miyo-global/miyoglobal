"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type CSSProperties } from "react";
import { Logo } from "./Logo";
import { isActive, LOGIN, MENU, NAV, WHO } from "./nav";

const PILL = "h-11 items-center rounded-full px-[22px] font-label text-[15px] font-medium whitespace-nowrap transition-colors duration-200";
const TINT = "bg-primary/8 hover:bg-primary/16";

/** One header for every page outside the workspaces. Sizes, colours and links match the homepage's header once it is scrolled. */
export function SiteHeader() {
  const path = usePathname() ?? "/";
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  // Close on navigation, and when the window grows past the width that has a menu.
  useEffect(() => close(), [path]);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 64rem)");
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  return (
    <header className="site-header sticky top-0 z-40 bg-surface/95 backdrop-blur-md">
      <div className="relative flex h-16 items-center justify-between px-5 md:h-18 lg:h-21 xl:px-10">
        {/* The homepage is its own document, so these are plain links. */}
        <div className="nav-start text-on-surface">
          <a href="/" className="flex h-11 items-center">
            <Logo className="h-8 w-auto" label="MIYO Global, home" />
          </a>
          <div className="who" role="group" aria-label="I am">
            {WHO.map((w) => (
              <a key={w.href} href={w.href} aria-current={w.pages.some((p) => isActive(p, path)) ? "true" : undefined}>
                <span>{w.label}</span>
              </a>
            ))}
          </div>
        </div>
        <nav aria-label="Primary" className="absolute left-1/2 top-1/2 hidden -translate-1/2 lg:block">
          <ul className="nav-links">
            {NAV.map((n) => (
              <li key={n.href} className="nav-item">
                <Link href={n.href} aria-current={isActive(n.href, path) ? "page" : undefined} className="nav-link">
                  {n.label}
                  <svg viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 1l4 4 4-4" />
                  </svg>
                </Link>
                <div className="mega" style={{ "--n": n.menu.length } as CSSProperties}>
                  <ul>
                    {n.menu.map((m) => (
                      <li key={m.href}>
                        <Link href={m.href}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- already sized thumbnails, loaded when the menu opens */}
                          <img src={`/home/assets/menu/${m.img}.webp`} alt="" width={360} height={400} loading="lazy" />
                          {m.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Link href={LOGIN.href} aria-current={isActive(LOGIN.href, path) ? "page" : undefined} className={`${PILL} ${TINT} hidden text-on-surface lg:flex`}>
            {LOGIN.label}
          </Link>
          <button type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} className={`relative size-12 rounded-full active:scale-[0.96] lg:hidden ${TINT}`}>
            <span className="absolute left-4 top-[19px] h-0.5 w-4 rounded-full bg-primary" />
            <span className="absolute left-4 top-[27px] h-0.5 w-4 rounded-full bg-primary" />
          </button>
        </div>
      </div>

      <dialog ref={menu} aria-label="Menu" className="site-menu m-0 h-dvh max-h-none w-full max-w-none bg-primary p-0 text-on-primary lg:hidden">
        <div className="flex min-h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between px-5 md:h-18">
            <Logo className="h-8 w-auto" />
            <button type="button" aria-label="Close menu" onClick={close} className="relative size-12 rounded-full bg-on-primary/8 hover:bg-on-primary/16 active:scale-[0.96]">
              <span className="absolute left-4 top-[22px] h-0.5 w-4 rotate-45 rounded-full bg-on-primary" />
              <span className="absolute left-4 top-[22px] h-0.5 w-4 -rotate-45 rounded-full bg-on-primary" />
            </button>
          </div>
          <div className="mx-5 mb-5 mt-2 flex flex-1 flex-col rounded-lg bg-surface p-6 text-on-surface">
            <nav aria-label="Menu" className="flex flex-1 flex-col">
              <ul className="flex flex-1 flex-col">
                {MENU.map((n) => {
                  const on = isActive(n.href, path);
                  const cls = "flex w-full items-center justify-between py-3 font-headline text-title-lg text-on-surface";
                  const inner = (
                    <>
                      {n.label}
                      {on && <span className="size-2 rounded-full bg-accent" aria-hidden="true" />}
                    </>
                  );
                  return (
                    <li key={n.href} className="flex flex-1 items-center border-t border-outline-variant first:border-t-0">
                      {n.href === "/" ? <a href="/" className={cls}>{inner}</a> : <Link href={n.href} onClick={close} aria-current={on ? "page" : undefined} className={cls}>{inner}</Link>}
                    </li>
                  );
                })}
              </ul>
            </nav>
            <Link href="/contact" onClick={close} className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 font-label text-label-lg text-on-accent">
              Contact us
            </Link>
          </div>
        </div>
      </dialog>
      <Script src="/home/assets/menu/menu.js" strategy="lazyOnload" />
    </header>
  );
}
