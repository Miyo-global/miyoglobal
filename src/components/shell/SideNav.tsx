'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Menu, X } from '@/components/icons'
import { cn } from '@/lib/cn'
import { Wordmark } from './Wordmark'
import { NAV_ICONS } from './nav-icons'

export type NavItem = { href: string; label: string; icon: string; count?: number; match?: string }
export type NavGroup = { label?: string; items: NavItem[] }

function isActive(pathname: string, item: NavItem) {
  const base = item.match ?? item.href
  if (base === '/admin') return pathname === '/admin'
  return pathname === base || pathname.startsWith(base + '/')
}

function Items({
  groups,
  pathname,
  compact,
  onNav,
}: {
  groups: NavGroup[]
  pathname: string
  compact?: boolean
  onNav?: () => void
}) {
  return (
    <nav aria-label="Main" className="space-y-5">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.label && (
            <p
              className={cn('mb-1 px-3 text-overline uppercase text-navy-300', compact && 'lg:block hidden')}
            >
              {g.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const Icon = NAV_ICONS[it.icon]
              const active = isActive(pathname, it)
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    onClick={onNav}
                    aria-current={active ? 'page' : undefined}
                    title={it.label}
                    className={cn(
                      'flex h-11 items-center gap-3 rounded-md px-3 text-body-sm font-medium transition-colors duration-fast',
                      active
                        ? 'bg-navy-800 text-white'
                        : 'text-navy-100 hover:bg-navy-800/60 hover:text-white',
                      compact && 'justify-center lg:justify-start',
                    )}
                  >
                    {Icon && <Icon size={20} strokeWidth={1.5} aria-hidden className="shrink-0" />}
                    <span className={cn(compact && 'hidden lg:inline')}>{it.label}</span>
                    {!!it.count && (
                      <span
                        className={cn(
                          'ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 font-mono text-[12px] text-navy-900',
                          compact && 'hidden lg:inline-flex',
                        )}
                      >
                        {it.count}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function SideNav({
  groups,
  home,
  footer,
}: {
  groups: NavGroup[]
  home: string
  footer?: React.ReactNode
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  return (
    <>
      <aside className="on-navy sticky top-0 hidden h-[calc(100vh-32px)] w-16 shrink-0 flex-col overflow-y-auto bg-navy-900 px-2 py-4 md:flex lg:w-60 lg:px-3">
        <div className="mb-6 px-2">
          <Wordmark href={home} light className="hidden lg:inline-flex" />
          <Wordmark href={home} light className="text-[16px] lg:hidden" />
        </div>
        <Items groups={groups} pathname={pathname} compact />
        {footer && <div className="mt-auto hidden pt-6 lg:block">{footer}</div>}
      </aside>
      <div className="on-navy sticky top-0 z-30 flex h-14 items-center justify-between bg-navy-900 px-4 md:hidden">
        <Wordmark href={home} light />
        <button
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="-mr-2 flex h-11 w-11 items-center justify-center text-white"
        >
          <Menu size={22} strokeWidth={1.5} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setOpen(false)} />
          <div className="on-navy absolute inset-y-0 left-0 w-72 overflow-y-auto bg-navy-900 px-3 py-4">
            <div className="mb-6 flex items-center justify-between px-2">
              <Wordmark href={home} light />
              <button
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 items-center justify-center text-white"
              >
                <X size={22} strokeWidth={1.5} />
              </button>
            </div>
            <Items groups={groups} pathname={pathname} onNav={() => setOpen(false)} />
            {footer && <div className="pt-6">{footer}</div>}
          </div>
        </div>
      )}
    </>
  )
}
