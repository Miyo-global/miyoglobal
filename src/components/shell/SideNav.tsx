'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { LogOut, Menu, X } from '@/components/icons'
import { LogoutLink } from '@/components/ui/LogoutLink'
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

function Items({ groups, pathname, onNav }: { groups: NavGroup[]; pathname: string; onNav?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-lg text-body-sm">
      {groups.map((g, gi) => (
        <div key={gi} className="flex flex-col gap-xs">
          {g.label && (
            <span className="px-sm text-label-sm uppercase tracking-wider text-outline-strong">
              {g.label}
            </span>
          )}
          {g.items.map((it) => {
            const Icon = NAV_ICONS[it.icon]
            const active = isActive(pathname, it)
            return (
              <Link
                key={it.href + it.label}
                href={it.href}
                onClick={onNav}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[40px] items-center justify-between gap-sm rounded px-sm py-sm transition-colors duration-state-change',
                  active
                    ? 'bg-secondary-navy font-semibold text-on-primary'
                    : 'text-outline-strong hover:bg-secondary-navy hover:text-on-primary',
                )}
              >
                <span className="flex items-center gap-sm">
                  {Icon && (
                    <Icon
                      aria-hidden
                      strokeWidth={1.75}
                      className={cn('h-4 w-4 shrink-0', active && 'text-brand-gold')}
                    />
                  )}
                  {it.label}
                </span>
                {!!it.count && (
                  <span className="rounded bg-secondary-navy px-xs font-mono text-mono-sm tabular-nums text-brand-gold">
                    {it.count}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

/** Signed-in user and a sign-out button, at the foot of every sidebar. */
function NavFooter({ name, detail }: { name: string; detail?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-md border-t border-secondary-navy p-lg text-label-sm">
      <div className="min-w-0">
        <div className="truncate font-medium text-on-primary">{name}</div>
        {detail && <div className="text-outline-strong">{detail}</div>}
      </div>
      <LogoutLink className="flex h-9 shrink-0 items-center gap-1.5 rounded-md px-2 text-label-sm text-on-primary hover:bg-secondary-navy">
        <LogOut size={16} strokeWidth={1.75} aria-hidden />
        Sign out
      </LogoutLink>
    </div>
  )
}

export function SideNav({
  groups,
  home,
  title = 'MIYO Global',
  subtitle,
  footer,
}: {
  groups: NavGroup[]
  home: string
  title?: string
  subtitle?: React.ReactNode
  footer?: { name: string; detail?: React.ReactNode }
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const foot = footer && <NavFooter {...footer} />
  return (
    <>
      <aside className="on-navy sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-secondary-navy bg-primary text-on-primary md:flex">
        <div className="flex flex-col gap-xl p-lg">
          <Wordmark href={home} light title={title} subtitle={subtitle} />
          <Items groups={groups} pathname={pathname} />
        </div>
        {foot}
      </aside>
      <div className="on-navy sticky top-0 z-30 flex h-14 items-center justify-between bg-primary px-lg md:hidden">
        <Wordmark href={home} light title={title} />
        <button
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="-mr-2 flex h-11 w-11 items-center justify-center text-on-primary"
        >
          <Menu size={22} strokeWidth={1.75} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-deep-navy/50" onClick={() => setOpen(false)} />
          <div className="on-navy absolute inset-y-0 left-0 flex w-72 flex-col justify-between overflow-y-auto bg-primary">
            <div className="flex flex-col gap-xl p-lg">
              <div className="flex items-center justify-between">
                <Wordmark href={home} light title={title} subtitle={subtitle} />
                <button
                  aria-label="Close menu"
                  onClick={() => setOpen(false)}
                  className="flex h-11 w-11 items-center justify-center text-on-primary"
                >
                  <X size={22} strokeWidth={1.75} />
                </button>
              </div>
              <Items groups={groups} pathname={pathname} onNav={() => setOpen(false)} />
            </div>
            {foot}
          </div>
        </div>
      )}
    </>
  )
}

/** Sidebar for laptop and desktop only (lg and up); phones keep their own header and tab bar. */
export function DesktopSideNav({
  groups,
  home,
  title = 'MIYO Global',
  subtitle,
  footer,
}: {
  groups: NavGroup[]
  home: string
  title?: string
  subtitle?: React.ReactNode
  footer?: { name: string; detail?: React.ReactNode }
}) {
  const pathname = usePathname()
  return (
    <aside className="on-navy hidden w-64 shrink-0 border-r border-secondary-navy bg-primary text-on-primary lg:block">
      <div className="sticky top-0 flex max-h-screen flex-col overflow-y-auto">
        <div className="flex flex-col gap-xl p-lg">
          <Wordmark href={home} light title={title} subtitle={subtitle} />
          <Items groups={groups} pathname={pathname} />
        </div>
        {footer && <NavFooter {...footer} />}
      </div>
    </aside>
  )
}
