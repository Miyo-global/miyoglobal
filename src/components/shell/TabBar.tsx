'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { NAV_ICONS } from './nav-icons'
import type { NavItem } from './SideNav'

export function TabBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-outline bg-surface-card pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      <ul className="mx-auto grid max-w-candidate grid-cols-4">
        {items.map((it) => {
          const Icon = NAV_ICONS[it.icon]
          const active = pathname.startsWith(it.match ?? it.href)
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-medium',
                  active ? 'text-primary' : 'text-text-secondary',
                )}
              >
                {Icon && <Icon size={22} strokeWidth={1.5} aria-hidden />}
                {it.label}
                {!!it.count && (
                  <span
                    className="absolute right-[28%] top-2 h-2 w-2 rounded-full bg-brand-gold"
                    aria-label={`${it.count} new`}
                  />
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function TopTabs({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
      {items.map((it) => {
        const active = pathname.startsWith(it.match ?? it.href)
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex h-11 items-center rounded px-3 text-body-sm font-medium',
              active ? 'bg-navy-100 text-primary' : 'text-on-surface hover:bg-surface-container',
            )}
          >
            {it.label}
            {!!it.count && (
              <span className="ml-1.5 h-2 w-2 rounded-full bg-brand-gold" aria-label={`${it.count} new`} />
            )}
          </Link>
        )
      })}
    </nav>
  )
}
