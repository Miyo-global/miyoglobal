"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

export type NavItem = { href: string; label: string; icon: IconName; badge?: number };

export function NavLinks({ items, label, onNavigate }: { items: NavItem[]; label: string; onNavigate?: () => void }) {
  const path = usePathname() ?? "";
  return (
    <nav aria-label={label}>
      <ul className="flex flex-col gap-1">
        {items.map((n) => {
          const on = path === n.href || path.startsWith(`${n.href}/`);
          return (
            <li key={n.href}>
              <Link href={n.href} onClick={onNavigate} aria-current={on ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-DEFAULT px-3 font-label text-label-lg ${on ? "bg-primary text-on-primary" : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"}`}>
                <Icon name={n.icon} className="size-5 shrink-0" />
                {n.label}
                {n.badge ? <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-label-sm text-on-accent" aria-label={`${n.badge} unread`}>{n.badge}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function MobileNav({ items, label, children }: { items: NavItem[]; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label="Open menu" onClick={() => ref.current?.showModal()} className="inline-flex size-11 items-center justify-center rounded-DEFAULT border border-outline-variant text-on-surface">
        <Icon name="menu" className="size-6" />
      </button>
      <dialog ref={ref} aria-label="Menu" onClick={(e) => e.target === ref.current && close()} className="ml-auto mr-0 my-0 h-dvh max-h-none w-[min(320px,88vw)] max-w-none bg-surface p-0 backdrop:bg-primary/50">
        <div className="flex min-h-full flex-col gap-5 p-4">
          <button type="button" aria-label="Close menu" onClick={close} className="inline-flex size-11 items-center justify-center self-end rounded-DEFAULT text-on-surface">
            <Icon name="close" className="size-6" />
          </button>
          <NavLinks items={items} label={label} onNavigate={close} />
          <div className="mt-auto">{children}</div>
        </div>
      </dialog>
    </>
  );
}
