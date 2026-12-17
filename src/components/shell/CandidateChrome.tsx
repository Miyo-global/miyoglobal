'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeft, Bell, Bookmark, Eye, Settings } from '@/components/icons'
import { cn } from '@/lib/cn'
import { Logo } from './Wordmark'
import { NAV_ICONS } from './nav-icons'
import type { NavItem } from './SideNav'

type Head = { title: string; back?: string; tabs?: boolean; action?: 'home' | 'profile' | 'pitch' | 'roles' }

/** Stitch candidate screens: which header and whether the bottom navigation shows. */
function headFor(path: string): Head | null {
  if (/^\/c\/matches\/[^/]+$/.test(path)) return null
  if (/^\/c\/assessments\/[^/]+\/(exam|interview)$/.test(path)) return null
  if (/^\/c\/assessments\/[^/]+\/start$/.test(path))
    return { title: 'Before you begin', back: '/c/assessments' }
  if (/^\/c\/assessments\/[^/]+\/result$/.test(path))
    return { title: 'Assessment result', back: '/c/assessments' }
  const fixed: Record<string, Head> = {
    '/c/home': { title: 'Home', tabs: true, action: 'home' },
    '/c/pitch': { title: 'Record pitch', tabs: true, action: 'pitch' },
    '/c/pitch/preview': { title: 'Pitch preview', back: '/c/pitch' },
    '/c/matches': { title: 'Matches', tabs: true },
    '/c/profile': { title: 'Profile', tabs: true, action: 'profile' },
    '/c/profile/preview': { title: 'Profile preview', back: '/c/profile' },
    '/c/roles': { title: 'Roles for you', back: '/c/home', tabs: true, action: 'roles' },
    '/c/roles/interested': { title: 'Interested roles', back: '/c/roles' },
    '/c/select': { title: 'Introductions', back: '/c/home' },
    '/c/notifications': { title: 'Notifications', back: '/c/home' },
    '/c/settings': { title: 'Settings & privacy', back: '/c/home' },
    '/c/assessments': { title: 'Skill assessments', back: '/c/home' },
  }
  return fixed[path] ?? { title: 'MIYO', back: '/c/home' }
}

const iconBtn =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] text-primary hover:bg-surface'

/** Phone header: back button or logo, the screen title, and the one shortcut that screen needs. */
export function CandidateHeader({ unread, live }: { unread: number; live?: boolean }) {
  const h = headFor(usePathname())
  if (!h) return null
  return (
    <div className="flex h-[60px] items-center gap-sm border-b border-outline bg-surface-card px-md">
      {h.back ? (
        <Link href={h.back} aria-label="Back" className={iconBtn}>
          <ArrowLeft className="size-5" strokeWidth={1.8} aria-hidden />
        </Link>
      ) : (
        <Link href="/c/home" aria-label="MIYO Global home" className="shrink-0 rounded-[8px] px-xs">
          <Logo className="h-7" />
        </Link>
      )}
      <span className="min-w-0 flex-1 truncate font-heading text-title-md text-primary">{h.title}</span>
      {!live && (
        <span className="hidden shrink-0 rounded-full bg-gold-container px-[9px] py-[3px] text-[0.75rem] font-bold text-on-gold-container min-[380px]:inline">
          Sample
        </span>
      )}
      {h.action === 'home' && (
        <>
          <Link
            href="/c/notifications"
            aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            className={cn(iconBtn, 'relative')}
          >
            <Bell className="size-5" strokeWidth={1.8} aria-hidden />
            {unread > 0 && (
              <span className="absolute right-[9px] top-[9px] size-2 rounded-full bg-brand-gold ring-2 ring-surface-card" />
            )}
          </Link>
          <Link href="/c/settings" aria-label="Settings" className={iconBtn}>
            <Settings className="size-5" strokeWidth={1.8} aria-hidden />
          </Link>
        </>
      )}
      {h.action === 'profile' && (
        <Link href="/c/profile/preview" aria-label="Preview as recruiter" className={iconBtn}>
          <Eye className="size-5" strokeWidth={1.8} aria-hidden />
        </Link>
      )}
      {h.action === 'pitch' && (
        <Link
          href="/c/pitch/preview"
          className="inline-flex min-h-[40px] shrink-0 items-center rounded-[10px] px-sm text-label-md text-primary hover:bg-surface"
        >
          Preview
        </Link>
      )}
      {h.action === 'roles' && (
        <Link href="/c/roles/interested" aria-label="Interested roles" className={iconBtn}>
          <Bookmark className="size-5" strokeWidth={1.8} aria-hidden />
        </Link>
      )}
    </div>
  )
}

export function CandidateTabBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  const h = headFor(pathname)
  if (!h?.tabs) return null
  return (
    <nav
      aria-label="Main"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-outline bg-surface-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto grid h-[64px] max-w-[560px] grid-cols-4">
        {items.map((it) => {
          const Icon = NAV_ICONS[it.icon]
          const active = pathname.startsWith(it.match ?? it.href)
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex flex-col items-center justify-center gap-[3px] text-[0.8125rem]',
                active ? 'font-bold text-gold-700' : 'font-medium text-text-secondary hover:text-primary',
              )}
            >
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-x-[28%] top-0 h-[3px] rounded-b-full bg-brand-gold"
                />
              )}
              {Icon && <Icon className="size-[21px]" strokeWidth={active ? 2.1 : 1.8} aria-hidden />}
              <span>{it.label}</span>
              {!!it.count && (
                <span
                  className="absolute right-[28%] top-[9px] size-2 rounded-full bg-brand-gold ring-2 ring-surface-card"
                  aria-label={`${it.count} new`}
                />
              )}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

/** Card-sized screens (decks, recorder, timed assessments) stay narrow on laptops; the rest use the full content width. */
function isNarrow(path: string) {
  return (
    /^\/c\/(roles|pitch)(\/|$)/.test(path) ||
    /^\/c\/profile\/preview$/.test(path) ||
    /^\/c\/assessments\/[^/]+\/(start|exam|interview|result)$/.test(path)
  )
}

export function CandidateMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const narrow = isNarrow(pathname)
  const tabs = headFor(pathname)?.tabs
  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-1 flex-col gap-lg',
        narrow ? 'max-w-[720px]' : 'max-w-none',
        tabs && 'pb-[84px] lg:pb-0',
      )}
    >
      {children}
    </div>
  )
}
