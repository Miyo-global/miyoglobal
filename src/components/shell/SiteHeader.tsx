"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAV } from "./nav";

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/**
 * Sticky header: logo, audience mega-menus (hairline text lists, no icon cards), Request talent + Search jobs.
 * Transparent over a navy hero until scrolled (CSS :has), solid paper after. Below 1200px a full-screen drawer.
 */
export function SiteHeader({ active }: { active?: string }) {
  const pathname = usePathname() ?? "/";
  const current = active ?? pathname;
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const root = useRef<HTMLElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);

  // Any navigation closes menus.
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(null);
    setDrawer(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open && !drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (drawer) {
        setDrawer(false);
        menuBtn.current?.focus();
      } else if (open) {
        (document.getElementById(`nav-btn-${open}`) as HTMLButtonElement | null)?.focus();
        setOpen(null);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (open && root.current && !root.current.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open, drawer]);

  useEffect(() => {
    document.documentElement.classList.toggle("drawer-open", drawer);
  }, [drawer]);

  return (
    <header ref={root} className={`site-header${scrolled ? " is-scrolled" : ""}${open || drawer ? " is-open" : ""}`}>
      <div className="wrap site-header-bar">
        <Link className="site-logo" href="/" aria-label="MIYO Global, home">
          <Image src="/images/logo-web.png" alt="MIYO Global" width={89} height={48} priority />
        </Link>

        <nav className="site-nav" aria-label="Main">
          <ul role="list" className="site-nav-list">
            {NAV.map((g) => (
              <li key={g.id} className="site-nav-item">
                <button
                  id={`nav-btn-${g.id}`}
                  type="button"
                  className={`site-nav-trigger${isActive(current, g.href) ? " is-current" : ""}`}
                  aria-expanded={open === g.id}
                  aria-controls={`nav-panel-${g.id}`}
                  onClick={() => setOpen(open === g.id ? null : g.id)}
                >
                  {g.label}
                  <span className="site-nav-caret" aria-hidden="true" />
                </button>
                <div id={`nav-panel-${g.id}`} className="mega" hidden={open !== g.id}>
                  <div className="wrap mega-inner">
                    <p className="mega-title">
                      <Link href={g.href} className="h3" onClick={() => setOpen(null)}>
                        {g.label}
                      </Link>
                    </p>
                    {g.columns.map((c) => (
                      <div key={c.title} className="mega-col">
                        <p className="mono mega-col-title">{c.title}</p>
                        <ul role="list">
                          {c.links.map((l) => (
                            <li key={l.href}>
                              <Link href={l.href} aria-current={current === l.href ? "page" : undefined} onClick={() => setOpen(null)}>
                                <span className="mega-link-label">{l.label}</span>
                                {l.note && <span className="mega-link-note">{l.note}</span>}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-actions">
          <Link className="btn btn-secondary site-action-jobs" href="/jobs" data-event="cta_search_jobs">
            <span>Search jobs</span>
          </Link>
          <Link className="btn btn-primary site-action-talent" href="/employers/request-talent" data-event="cta_request_talent">
            <span>Request talent</span>
          </Link>
          <button ref={menuBtn} type="button" className="site-menu-btn" aria-expanded={drawer} aria-controls="site-drawer" onClick={() => setDrawer(!drawer)}>
            <span className="mono">{drawer ? "Close" : "Menu"}</span>
            <span className={`burger${drawer ? " is-x" : ""}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="site-drawer" className="drawer" hidden={!drawer}>
        <nav aria-label="Main" className="drawer-nav">
          {NAV.map((g) => (
            <details key={g.id} className="drawer-group">
              <summary className="h3">{g.label}</summary>
              <ul role="list">
                <li>
                  <Link href={g.href}>Overview</Link>
                </li>
                {g.columns.flatMap((c) => c.links).filter((l) => l.href !== g.href).map((l) => (
                  <li key={l.href}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>
        <div className="drawer-actions">
          <Link className="btn btn-secondary" href="/jobs">
            <span>Search jobs</span>
          </Link>
          <Link className="btn btn-primary" href="/employers/request-talent">
            <span>Request talent</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
