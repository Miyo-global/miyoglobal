import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { PageTop } from '@/components/candidate/PageTop'
import { MarkAllRead } from '@/components/shared/MarkAllRead'
import { Bell, ChevronRight } from '@/components/icons'
import { EmptyState, RowList, Section } from '@/components/ui/Misc'
import { formatDateTime, zoneFor } from '@/lib/dates'
import { cn } from '@/lib/cn'

export const metadata = { title: 'Notifications' }

/** Kinds that ask the candidate to decide or reply. Everything else is an update. */
const ACTIONABLE =
  /^(MATCH_REQUESTED|REPLY_DUE|INTERVIEW_PROPOSED|SELECT_PERMISSION_ASKED|SELECT_INTERVIEW|NEW_MESSAGE)/

/** A notification only ever links inside the candidate area or to a neutral page. */
const safeHref = (href: string | null) =>
  href && /^\/(c\/|onboarding|legal\/|account)/.test(href) ? href : null

export default async function Page() {
  const u = await pageUser('CANDIDATE', { allowOnboarding: true })
  const rows = await db.notification.findMany({
    where: { userId: u.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
  const zone = zoneFor(u.country)
  const unread = rows.filter((r) => !r.readAt).length
  const todo = rows.filter((n) => !n.readAt && ACTIONABLE.test(n.kind))
  const updates = rows.filter((n) => !todo.includes(n))

  const row = (n: (typeof rows)[number], action: boolean) => {
    const href = safeHref(n.href)
    const inner = (
      <>
        <span
          aria-label={n.readAt ? undefined : 'Unread'}
          className={cn(
            'mt-[7px] size-2 shrink-0 rounded-full',
            n.readAt ? 'bg-transparent' : 'bg-brand-gold',
          )}
        />
        <span className="min-w-0 flex-1">
          <span
            className={cn('block text-body-md text-on-surface', n.readAt ? 'font-medium' : 'font-semibold')}
          >
            {n.title}
          </span>
          <span className="mt-xs block text-body-sm text-text-secondary">{n.body}</span>
          <span className="tabular mt-xs block text-label-sm text-text-secondary">
            {formatDateTime(n.createdAt, zone)}
            {n.readAt ? ' · Read' : ''}
          </span>
        </span>
        {href && (
          <span
            className={cn(
              'mt-xs inline-flex shrink-0 items-center gap-xs text-label-md',
              action ? 'text-primary' : 'text-text-secondary',
            )}
          >
            {action ? 'Open' : null}
            <ChevronRight size={18} strokeWidth={1.8} aria-hidden />
          </span>
        )}
      </>
    )
    return (
      <li key={n.id}>
        {href ? (
          <Link href={href} className="flex items-start gap-md px-lg py-md hover:bg-surface sm:px-xl">
            {inner}
          </Link>
        ) : (
          <div className="flex items-start gap-md px-lg py-md sm:px-xl">{inner}</div>
        )}
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-xl">
      <PageTop title="Notifications" actions={unread > 0 && <MarkAllRead />}>
        <span className="tabular">{unread}</span> unread
        {todo.length > 0 && (
          <>
            {' '}
            · <span className="tabular">{todo.length}</span> waiting for you
          </>
        )}
      </PageTop>
      {rows.length === 0 ? (
        <EmptyState icon={Bell}>No notifications yet. Requests, replies and reviews show up here.</EmptyState>
      ) : (
        <>
          {todo.length > 0 && (
            <Section title="Waiting for you" description="Requests and replies that need your answer.">
              <RowList className="border-brand-gold" label="Waiting for you">
                {todo.map((n) => row(n, true))}
              </RowList>
            </Section>
          )}
          {updates.length > 0 && (
            <Section title="Recent updates">
              <RowList label="Recent updates">{updates.map((n) => row(n, false))}</RowList>
            </Section>
          )}
        </>
      )}
    </div>
  )
}
