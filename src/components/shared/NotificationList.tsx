import Link from 'next/link'
import { db } from '@/server/db'
import { Card, EmptyState } from '@/components/ui/Misc'
import { Bell } from '@/components/icons'
import { formatDateTime, zoneFor } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { MarkAllRead } from './MarkAllRead'

export async function NotificationList({ userId, country }: { userId: string; country: string }) {
  const rows = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
  const zone = zoneFor(country)
  const unread = rows.filter((r) => !r.readAt).length
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
          Notifications
        </h1>
        {unread > 0 && <MarkAllRead />}
      </div>
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={Bell}>
            No notifications yet. Requests, replies and reviews show up here.
          </EmptyState>
        </Card>
      ) : (
        <ul className="divide-y divide-outline overflow-hidden rounded-md border border-outline bg-surface-card">
          {rows.map((n) => (
            <li key={n.id}>
              <Link
                href={n.href || '#'}
                className={cn('block p-4 hover:bg-surface-container', !n.readAt && 'bg-gold-container')}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-center gap-2 font-semibold text-on-surface">
                    {!n.readAt && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-brand-gold" aria-label="Unread" />
                    )}
                    {n.title}
                  </p>
                  <span className="shrink-0 font-mono text-[12px] text-text-secondary">
                    {formatDateTime(n.createdAt, zone)}
                  </span>
                </div>
                <p className="mt-1 text-body-sm text-on-surface">{n.body}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
