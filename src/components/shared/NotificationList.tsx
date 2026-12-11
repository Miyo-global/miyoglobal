import Link from 'next/link'
import { db } from '@/server/db'
import { Card, EmptyState } from '@/components/ui/Misc'
import { Bell } from '@/components/icons'
import { formatDateTime, zoneFor } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { MarkAllRead } from './MarkAllRead'

export async function NotificationList({
  userId,
  country,
  title,
}: {
  userId: string
  country: string
  title?: string
}) {
  const rows = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
  const zone = zoneFor(country)
  const unread = rows.filter((r) => !r.readAt).length
  const groupOf = (kind: string) =>
    /^(MATCH_REQUESTED|REPLY_DUE)/.test(kind)
      ? 'Match requests'
      : /^(INTERVIEW|MESSAGE|MATCH|HIRE)/.test(kind)
        ? 'Interviews and messages'
        : /^(PITCH|ASSESSMENT|CERT)/.test(kind)
          ? 'Pitch and assessments'
          : /^SELECT/.test(kind)
            ? 'MIYO Select'
            : 'Account and company'
  const groups: [string, typeof rows][] = []
  for (const n of rows) {
    const g = groupOf(n.kind)
    const hit = groups.find(([k]) => k === g)
    if (hit) hit[1].push(n)
    else groups.push([g, [n]])
  }
  return (
    <div className={cn('flex flex-col gap-lg', title && 'mx-auto w-full max-w-[640px]')}>
      {title ? (
        <h1 className="font-headline text-headline-lg text-primary">{title}</h1>
      ) : (
        <h1 className="sr-only">Notifications</h1>
      )}
      <div className="flex items-center justify-between gap-md">
        <p className="text-body-sm text-text-secondary">
          <span className="font-mono">{unread}</span> unread
        </p>
        {unread > 0 && <MarkAllRead />}
      </div>
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={Bell}>
            No notifications yet. Requests, replies and reviews show up here.
          </EmptyState>
        </Card>
      ) : (
        groups.map(([g, items]) => (
          <section key={g} className="flex flex-col gap-sm">
            <h2 className="text-label-sm font-semibold uppercase tracking-wider text-text-secondary">
              {g}
              {items.some((n) => !n.readAt) ? ' (unread)' : ''}
            </h2>
            <ul className="flex flex-col gap-sm">
              {items.map((n) => (
                <li key={n.id}>
                  <Link
                    href={n.href || '#'}
                    className={cn(
                      'block rounded-md border bg-surface-card p-lg hover:border-outline-strong',
                      n.readAt ? 'border-outline' : 'border-brand-gold',
                    )}
                  >
                    <div className="flex items-start justify-between gap-md">
                      <p className="text-label-lg font-semibold text-on-surface">{n.title}</p>
                      {!n.readAt && (
                        <span
                          className="mt-xs h-2 w-2 shrink-0 rounded-full bg-brand-gold"
                          aria-label="Unread"
                        />
                      )}
                    </div>
                    <p className="mt-xs text-body-sm text-text-secondary">{n.body}</p>
                    <p className="mt-xs font-mono text-mono-sm text-text-secondary">
                      {formatDateTime(n.createdAt, zone)}
                      {n.readAt ? ' · Read' : ''}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
