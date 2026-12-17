import Link from 'next/link'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { EmptyState, PageHeader } from '@/components/ui/Misc'
import { Bell, ChevronRight } from '@/components/icons'
import { formatDateTime, formatTime, zoneFor } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { MarkAllRead } from './MarkAllRead'

const KIND = (kind: string) =>
  /^(MATCH_REQUESTED|REPLY_DUE)/.test(kind)
    ? 'Match request'
    : /^(INTERVIEW)/.test(kind)
      ? 'Interview'
      : /^(MESSAGE)/.test(kind)
        ? 'Message'
        : /^(MATCH|HIRE)/.test(kind)
          ? 'Match'
          : /^(PITCH|ASSESSMENT|CERT)/.test(kind)
            ? 'Pitch and assessments'
            : /^SELECT/.test(kind)
              ? 'MIYO Select'
              : 'Account and company'

const DEST: [RegExp, string][] = [
  [/^\/[rc]\/matches/, 'Matches'],
  [/^\/[rc]\/select/, 'MIYO Select'],
  [/^\/r\/roles/, 'Roles'],
  [/^\/r\/deck/, 'Candidate deck'],
  [/^\/r\/shortlist/, 'Shortlist'],
  [/^\/r\/pipeline/, 'Pipeline'],
  [/^\/r\/billing/, 'Billing'],
  [/^\/r\/company/, 'Company'],
  [/^\/r\/team/, 'Team'],
  [/^\/r\/candidates/, 'Candidate'],
  [/^\/c\/pitch/, 'Pitch'],
  [/^\/c\/profile/, 'Profile'],
  [/^\/c\/assessments/, 'Assessments'],
  [/^\/c\/roles/, 'Roles'],
  [/^\/c\/settings/, 'Settings'],
  [/^\/admin/, 'Desk'],
]
const destination = (href: string | null) => (href ? DEST.find(([re]) => re.test(href))?.[1] : undefined)

/** Calendar day in the person's zone, so "Today" means their today. */
const dayKey = (d: Date, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d)

export async function NotificationList({
  userId,
  country,
  title,
  aside,
}: {
  userId: string
  country: string
  title?: string
  /** Optional content after the list, e.g. notification preferences. */
  aside?: React.ReactNode
}) {
  const [rows, t] = await Promise.all([
    db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    now(),
  ])
  const zone = zoneFor(country)
  const unread = rows.filter((r) => !r.readAt).length
  const today = dayKey(t, zone.tz)
  const yesterday = dayKey(new Date(t.getTime() - 864e5), zone.tz)
  const week = t.getTime() - 7 * 864e5
  const groupOf = (d: Date) => {
    const k = dayKey(d, zone.tz)
    if (k === today) return 'Today'
    if (k === yesterday) return 'Yesterday'
    if (d.getTime() >= week) return 'Earlier this week'
    return 'Older'
  }
  const groups: [string, typeof rows][] = []
  for (const n of rows) {
    const g = groupOf(n.createdAt)
    const hit = groups.find(([k]) => k === g)
    if (hit) hit[1].push(n)
    else groups.push([g, [n]])
  }
  const recent = (g: string) => g === 'Today' || g === 'Yesterday'

  const list =
    rows.length === 0 ? (
      <EmptyState icon={Bell}>No notifications yet. Requests, replies and reviews show up here.</EmptyState>
    ) : (
      <div className="flex flex-col gap-xl">
        {groups.map(([g, items]) => {
          const n = items.filter((x) => !x.readAt).length
          return (
            <section key={g} aria-labelledby={`notif-${g}`}>
              <h2 id={`notif-${g}`} className="mb-sm text-label-md text-text-secondary">
                {g}
                {n > 0 && <span className="text-on-surface"> · {n} unread</span>}
              </h2>
              <ul className="divide-y divide-outline overflow-hidden rounded-xl border border-outline bg-surface-card">
                {items.map((x) => {
                  const dest = destination(x.href)
                  return (
                    <li key={x.id}>
                      <Link
                        href={x.href || '#'}
                        className={cn(
                          'group flex gap-md px-lg py-md transition-colors duration-fast hover:bg-surface sm:px-xl',
                          !x.readAt && 'bg-gold-container/40',
                        )}
                      >
                        <span className="mt-[7px] w-2 shrink-0" aria-hidden>
                          {!x.readAt && <span className="block size-2 rounded-full bg-brand-gold" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-baseline justify-between gap-x-md">
                            <span
                              className={cn(
                                'text-label-lg',
                                x.readAt ? 'font-medium text-on-surface' : 'text-primary',
                              )}
                            >
                              {x.title}
                              <span className="sr-only">{x.readAt ? ' (read)' : ' (unread)'}</span>
                            </span>
                            <span className="tabular text-label-sm text-text-secondary">
                              {recent(g) ? formatTime(x.createdAt, zone) : formatDateTime(x.createdAt, zone)}
                            </span>
                          </span>
                          <span className="mt-[2px] block text-body-sm text-text-secondary">{x.body}</span>
                          <span className="mt-xs flex flex-wrap items-center gap-x-sm text-label-sm text-text-secondary">
                            <span>{KIND(x.kind)}</span>
                            {dest && (
                              <span className="inline-flex items-center gap-[2px] font-semibold text-primary group-hover:underline">
                                · Opens {dest}
                                <ChevronRight size={14} aria-hidden />
                              </span>
                            )}
                          </span>
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    )

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-md">
      <p className="text-body-sm text-text-secondary" aria-live="polite">
        <span className="tabular">{unread}</span> unread
      </p>
      {unread > 0 && <MarkAllRead />}
    </div>
  )

  if (!title)
    return (
      <div className="flex flex-col gap-lg">
        <h1 className="sr-only">Notifications</h1>
        {header}
        {list}
        {aside}
      </div>
    )

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader title={title} actions={unread > 0 ? <MarkAllRead /> : undefined}>
        <span className="tabular">{unread}</span> unread
      </PageHeader>
      <div className="flex max-w-3xl flex-col gap-2xl">
        {list}
        {aside}
      </div>
    </div>
  )
}
