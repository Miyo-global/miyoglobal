"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "./Logo";
import { isActive, MENU, NAV } from "./nav";

/** The homepage's dashed pill outline. It closes into a solid line on hover and on the current page. */
const Outline = ({ on, strong }: { on?: boolean; strong?: boolean }) => (
  <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
    <rect
      x="0.5"
      y="0.5"
      rx="23.5"
      fill="none"
      strokeWidth="1"
      className={`[width:calc(100%-1px)] [height:calc(100%-1px)] transition-[stroke-dasharray,stroke] duration-300 group-hover:[stroke-dasharray:8_0] group-hover:stroke-primary ${on ? "[stroke-dasharray:8_0] stroke-primary" : `[stroke-dasharray:4_4] ${strong ? "stroke-primary/40" : "stroke-primary/15"}`}`}
    />
  </svg>
);
const LIFT = "group relative transition-transform duration-300 ease-surface-enter hover:-translate-y-1 active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none";
const LABEL = "font-label text-[14px] font-medium uppercase tracking-[0.06em] whitespace-nowrap text-on-surface";

const Arrow = () => (
  <svg width="12" height="8" viewBox="0 0 12 8" fill="none" className="transition-transform duration-300 group-hover:-rotate-45" aria-hidden="true">
    <path d="M0 4H12M8 8C9 6.2 10.3 4.7 12 4C10.3 3.3 9 1.8 8 0" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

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
        <a href="/" className="flex h-11 items-center text-on-surface">
          <Logo className="h-8 w-auto" label="MIYO Global, home" />
        </a>
        <nav aria-label="Primary" className="absolute left-1/2 top-1/2 hidden -translate-1/2 lg:block">
          <ul className="flex gap-1 min-[1200px]:gap-2">
            {NAV.map((n) => {
              const on = isActive(n.href, path);
              return (
                <li key={n.href}>
                  <Link href={n.href} aria-current={on ? "page" : undefined} className={`${LIFT} ${LABEL} flex h-12 items-center rounded-full px-3 min-[1200px]:px-6`}>
                    <Outline on={on} />
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/contact" data-event="cta_lets_talk" className={`${LIFT} ${LABEL} hidden h-12 items-center gap-3 rounded-full pl-6 pr-2 md:inline-flex`}>
            <Outline strong />
            Let&apos;s talk
            <span className="flex size-8 items-center justify-center rounded-full border border-primary/40 transition-colors duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-on-primary">
              <Arrow />
            </span>
          </Link>
          <button type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} className="group relative size-12 rounded-full active:scale-[0.96] lg:hidden">
            <Outline strong />
            <span className="absolute left-4 top-[19px] h-0.5 w-4 rounded-full bg-primary" />
            <span className="absolute left-4 top-[27px] h-0.5 w-4 rounded-full bg-primary" />
          </button>
        </div>
      </div>

      <dialog ref={menu} aria-label="Menu" className="site-menu m-0 h-dvh max-h-none w-full max-w-none bg-primary p-0 text-on-primary lg:hidden">
        <div className="flex min-h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between px-5 md:h-18">
            <Logo className="h-8 w-auto" />
            <button type="button" aria-label="Close menu" onClick={close} className="relative size-12 rounded-full border border-dashed border-on-primary/50 active:scale-[0.96]">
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
              Let&apos;s talk
            </Link>
          </div>
        </div>
      </dialog>
    </header>
  );
}
