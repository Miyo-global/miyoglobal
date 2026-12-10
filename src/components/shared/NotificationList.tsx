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
        <h1 className="font-serif text-h1-m text-navy-900 sm:text-h1">Notifications</h1>
        {unread > 0 && <MarkAllRead />}
      </div>
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={Bell}>
            No notifications yet. Requests, replies and reviews show up here.
          </EmptyState>
        </Card>
      ) : (
        <ul className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white">
          {rows.map((n) => (
            <li key={n.id}>
              <Link
                href={n.href || '#'}
                className={cn('block p-4 hover:bg-stone-100', !n.readAt && 'bg-gold-50')}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-center gap-2 font-semibold text-ink">
                    {!n.readAt && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-gold-500" aria-label="Unread" />
                    )}
                    {n.title}
                  </p>
                  <span className="shrink-0 font-mono text-[12px] text-stone-600">
                    {formatDateTime(n.createdAt, zone)}
                  </span>
                </div>
                <p className="mt-1 text-body-sm text-stone-700">{n.body}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
