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
  'inline-flex h-[44px] w-[44px] items-center justify-center rounded text-primary hover:bg-surface-container'

export function CandidateHeader({ unread }: { unread: number }) {
  const h = headFor(usePathname())
  if (!h) return null
  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-[60px] items-center border-b border-outline bg-surface px-lg lg:px-2xl',
        h.back && !h.action ? 'gap-md' : 'justify-between',
      )}
    >
      {h.back ? (
        <>
          <Link href={h.back} aria-label="Back" className={iconBtn}>
            <ArrowLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </Link>
          <span className="font-headline text-title-md text-primary">{h.title}</span>
        </>
      ) : (
        <div className="flex items-center gap-sm">
          <Logo className="h-7 lg:hidden" />
          <span className="font-headline text-title-md text-primary">{h.title}</span>
        </div>
      )}
      {h.action === 'home' && (
        <div className="flex items-center gap-xs">
          <Link
            href="/c/notifications"
            aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            className={cn(iconBtn, 'relative')}
          >
            <Bell className="h-5 w-5" strokeWidth={1.75} aria-hidden />
            {unread > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-gold" />}
          </Link>
          <Link href="/c/settings" aria-label="Settings" className={iconBtn}>
            <Settings className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </Link>
        </div>
      )}
      {h.action === 'profile' && (
        <Link
          href="/c/profile/preview"
          className="inline-flex min-h-[36px] items-center gap-xs rounded border border-outline bg-surface-card px-md py-xs text-label-sm text-primary"
        >
          <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          Preview as recruiter
        </Link>
      )}
      {h.action === 'pitch' && (
        <Link
          href="/c/pitch/preview"
          className="inline-flex min-h-[36px] items-center text-label-md text-primary underline"
        >
          Preview
        </Link>
      )}
      {h.action === 'roles' && (
        <Link href="/c/roles/interested" aria-label="Interested roles" className={iconBtn}>
          <Bookmark className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </Link>
      )}
    </header>
  )
}

export function CandidateTabBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  const h = headFor(pathname)
  if (!h?.tabs) return null
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-outline bg-surface-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto grid h-[68px] max-w-candidate grid-cols-4">
        {items.map((it) => {
          const Icon = NAV_ICONS[it.icon]
          const active = pathname.startsWith(it.match ?? it.href)
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex flex-col items-center justify-center gap-xs',
                active ? 'font-semibold text-primary' : 'text-text-secondary hover:text-primary',
              )}
            >
              {Icon && <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />}
              <span className="text-label-sm">{it.label}</span>
              {!!it.count && (
                <span
                  className="absolute right-[30%] top-3 h-2 w-2 rounded-full bg-brand-gold"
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
  const narrow = isNarrow(usePathname())
  return (
    <main
      id="main"
      className={cn(
        'mx-auto flex w-full flex-1 flex-col gap-lg px-lg py-xl lg:px-2xl lg:py-2xl',
        narrow ? 'lg:max-w-[720px]' : 'lg:max-w-content',
      )}
    >
      {children}
    </main>
  )
}
