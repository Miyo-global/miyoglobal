'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LogOut, Menu, X } from '@/components/icons'
import { LogoutLink } from '@/components/ui/LogoutLink'
import { cn } from '@/lib/cn'
import { Logo } from './Wordmark'
import { NAV_ICONS } from './nav-icons'

export type NavItem = { href: string; label: string; icon: string; count?: number; match?: string }
export type NavGroup = { label?: string; items: NavItem[] }
export type ShellAccount = { name: string; detail?: React.ReactNode }

function isActive(pathname: string, item: NavItem) {
  const base = item.match ?? item.href
  if (base === '/admin') return pathname === '/admin'
  return pathname === base || pathname.startsWith(base + '/')
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
}

function NavItems({ groups, pathname, onNav }: { groups: NavGroup[]; pathname: string; onNav?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-lg">
      {groups.map((g, gi) => (
        <div key={gi} className="flex flex-col gap-[3px]">
          {g.label && <span className="px-[13px] pb-[6px] text-overline text-text-secondary">{g.label}</span>}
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
                  'flex min-h-[44px] items-center gap-[12px] rounded-[10px] px-[13px] text-[0.9375rem] transition-colors duration-fast',
                  active
                    ? 'bg-gold-container font-bold text-primary'
                    : 'font-medium text-stone-700 hover:bg-surface hover:text-primary',
                )}
              >
                {Icon && <Icon aria-hidden strokeWidth={1.8} className="size-[19px] shrink-0" />}
                <span className="min-w-0 flex-1 truncate">{it.label}</span>
                {!!it.count && (
                  <span
                    className="tabular inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-primary px-1.5 text-[0.8125rem] font-bold text-on-primary"
                    aria-label={`${it.count} waiting`}
                  >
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

function AccountFooter({ account }: { account: ShellAccount }) {
  return (
    <div className="mt-auto flex items-center gap-[10px] border-t border-outline px-[6px] pt-[18px]">
      <span
        aria-hidden
        className="grid size-[38px] shrink-0 place-items-center rounded-full bg-info-container font-heading text-[0.875rem] font-bold text-primary"
      >
        {initials(account.name)}
      </span>
      <div className="min-w-0 flex-1 text-label-sm">
        <div className="truncate font-semibold text-primary">{account.name}</div>
        {account.detail && <div className="truncate text-text-secondary">{account.detail}</div>}
      </div>
      <LogoutLink className="grid size-10 shrink-0 place-items-center rounded-[10px] text-text-secondary hover:bg-surface hover:text-primary">
        <LogOut size={18} strokeWidth={1.8} aria-hidden />
        <span className="sr-only">Sign out</span>
      </LogoutLink>
    </div>
  )
}

function SidebarBody({
  groups,
  home,
  account,
  pathname,
  onNav,
  label,
}: {
  groups: NavGroup[]
  home: string
  account: ShellAccount
  pathname: string
  onNav?: () => void
  label?: string
}) {
  return (
    <div className="flex min-h-full flex-col gap-xl px-lg py-xl">
      <Link
        href={home}
        onClick={onNav}
        className="self-start rounded-[8px] px-[10px]"
        aria-label="MIYO Global home"
      >
        <Logo className="h-9" />
      </Link>
      {label && <p className="-mt-sm px-[13px] text-label-sm font-semibold text-text-secondary">{label}</p>}
      <NavItems groups={groups} pathname={pathname} onNav={onNav} />
      <AccountFooter account={account} />
    </div>
  )
}

/**
 * The signed-in workspace: a light sidebar with grouped navigation (laptop and up), a context bar that
 * names the workspace and whether its data is sample or real, and a drawer on smaller screens.
 */
export function AppShell({
  groups,
  home,
  label,
  account,
  context,
  status,
  actions,
  sample,
  mobileBar,
  footer,
  children,
}: {
  groups: NavGroup[]
  home: string
  /** Workspace name under the logo, e.g. the company or "Operations". */
  label?: string
  account: ShellAccount
  /** Left side of the context bar. */
  context: React.ReactNode
  /** A short status pill in the context bar. */
  status?: React.ReactNode
  /** Extra links in the context bar (notifications). */
  actions?: React.ReactNode
  /** Sample workspace: offers "Switch persona". */
  sample?: boolean
  /** Replaces the phone header (the candidate app has its own with back buttons). */
  mobileBar?: React.ReactNode
  /** Rendered after main, e.g. a phone tab bar. */
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  // Timed exam and interview screens hide the sidebar so nothing pulls attention from the task.
  const focus = /^\/c\/assessments\/[^/]+\/(exam|interview)$/.test(pathname)
  return (
    <div className={cn('min-h-screen bg-surface', !focus && 'lg:grid lg:grid-cols-[248px_minmax(0,1fr)]')}>
      <aside className={cn('no-print hidden border-r border-outline bg-surface-card', !focus && 'lg:block')}>
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarBody groups={groups} home={home} account={account} pathname={pathname} label={label} />
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header data-testid="demo-banner" className="no-print sticky top-0 z-30">
          {mobileBar && <div className="lg:hidden">{mobileBar}</div>}
          <div
            className={cn(
              'flex min-h-[60px] items-center gap-sm border-b border-outline bg-surface-card px-lg sm:gap-md sm:px-2xl lg:min-h-[68px]',
              !!mobileBar && 'hidden lg:flex',
            )}
          >
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="-ml-sm grid size-11 shrink-0 place-items-center rounded-[10px] text-primary hover:bg-surface lg:hidden"
            >
              <Menu size={22} strokeWidth={1.8} />
            </button>
            <Link href={home} className="shrink-0 rounded-[8px] lg:hidden" aria-label="MIYO Global home">
              <Logo className="h-8" />
            </Link>
            <div className="hidden min-w-0 flex-1 items-center gap-sm text-label-sm text-text-secondary sm:flex">
              {context}
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-xs sm:gap-md">
              <span className="hidden sm:contents">{status}</span>
              {actions}
              {sample && (
                <LogoutLink className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-[10px] px-sm text-label-sm font-semibold text-text-secondary hover:bg-surface hover:text-primary">
                  Switch persona
                </LogoutLink>
              )}
            </div>
          </div>
        </header>
        <main
          id="main"
          className="mx-auto flex w-full max-w-work flex-1 flex-col px-lg py-xl sm:px-2xl lg:py-[34px]"
        >
          {children}
        </main>
        {footer}
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-deep-navy/55" onClick={() => setOpen(false)} />
          <div className="rise-in absolute inset-y-0 left-0 w-[min(300px,86vw)] overflow-y-auto bg-surface-card shadow-3">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="absolute right-sm top-[18px] grid size-11 place-items-center rounded-[10px] text-primary hover:bg-surface"
            >
              <X size={22} strokeWidth={1.8} />
            </button>
            <SidebarBody
              groups={groups}
              home={home}
              account={account}
              pathname={pathname}
              label={label}
              onNav={() => setOpen(false)}
            />
            {sample && (
              <div className="px-lg pb-xl">
                <LogoutLink className="min-h-[44px] w-full rounded-[10px] border border-outline-strong text-label-md text-primary">
                  Switch persona
                </LogoutLink>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** Status pill for the context bar: sample data (amber) or the verified workspace (green). */
export function WorkspacePill({ live, children }: { live: boolean; children?: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[6px] whitespace-nowrap rounded-full px-[11px] py-[5px] text-[0.8125rem] font-bold',
        live ? 'bg-success-container text-on-success-container' : 'bg-gold-container text-on-gold-container',
      )}
    >
      {children ?? (live ? 'Verified workspace' : 'Sample data')}
    </span>
  )
}
