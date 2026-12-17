import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { EmptyState, PageHeader } from '@/components/ui/Misc'
import { FilterChip } from '@/components/ui/Table'
import { Button, LinkButton } from '@/components/ui/Button'
import { ChevronDown, ScrollText, Search } from '@/components/icons'
import { formatDate, formatDateTime } from '@/lib/dates'

export const metadata = { title: 'Audit log' }

const pretty = (v: unknown) =>
  v === null || v === undefined ? 'Nothing recorded' : JSON.stringify(v, null, 2)
/** The reason or note an action carried, if the service stored one with the change. */
function reasonOf(...vals: unknown[]) {
  for (const v of vals)
    if (v && typeof v === 'object')
      for (const k of ['reason', 'note', 'cancelReason', 'refundReason', 'reversalReason'])
        if (typeof (v as Record<string, unknown>)[k] === 'string') return (v as Record<string, string>)[k]
  return null
}

export default async function Audit({
  searchParams,
}: {
  searchParams: Promise<{ actor?: string; action?: string; target?: string; q?: string }>
}) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const rows = await db.auditLog.findMany({
    where: {
      ...(sp.actor ? { actorUserId: sp.actor } : {}),
      ...(sp.action ? { action: { startsWith: sp.action } } : {}),
      ...(sp.target ? { targetId: sp.target } : {}),
      ...(sp.q
        ? {
            OR: [
              { action: { contains: sp.q } },
              { targetType: { contains: sp.q.toUpperCase() } },
              { targetId: { contains: sp.q } },
              { actor: { fullName: { contains: sp.q } } },
            ],
          }
        : {}),
    },
    include: { actor: true },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  const [actors, kinds] = await Promise.all([
    db.user.findMany({ where: { role: 'ADMIN' } }),
    db.auditLog.findMany({ distinct: ['action'], select: { action: true } }),
  ])
  const groups = [...new Set(kinds.map((k) => k.action.split('.')[0]))].sort()
  const q = (o: Record<string, string | undefined>) =>
    `/admin/audit?${new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][])}`
  const filtered = !!(sp.actor || sp.action || sp.target || sp.q)
  // Group entries by day so the record reads as a timeline.
  const days: [string, typeof rows][] = []
  for (const a of rows) {
    const d = formatDate(a.createdAt)
    if (days.at(-1)?.[0] !== d) days.push([d, []])
    days.at(-1)![1].push(a)
  }
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Audit log">
        Append-only. Every desk, moderation, payment and verification action is recorded with who did it,
        when, and the values before and after.
      </PageHeader>

      <div className="flex flex-col gap-md rounded-xl border border-outline bg-surface-card p-lg">
        <form role="search" action="/admin/audit" className="flex flex-col gap-sm sm:flex-row">
          {sp.actor && <input type="hidden" name="actor" value={sp.actor} />}
          {sp.action && <input type="hidden" name="action" value={sp.action} />}
          {sp.target && <input type="hidden" name="target" value={sp.target} />}
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search action, target or person</span>
            <Search
              size={18}
              strokeWidth={1.8}
              className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2 text-text-secondary"
              aria-hidden
            />
            <input
              name="q"
              type="search"
              defaultValue={sp.q ?? ''}
              placeholder="Search action, target or person"
              className="h-12 w-full rounded-[10px] border border-field bg-surface-card pl-[42px] pr-[14px] text-base text-on-surface placeholder:text-stone-500 hover:border-navy-500 focus:border-primary"
            />
          </label>
          <Button type="submit" variant="secondary" className="min-h-12">
            Search
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Actor">
          <span className="w-14 text-label-sm text-text-secondary">Actor</span>
          <FilterChip href={q({ actor: undefined })} active={!sp.actor}>
            Anyone
          </FilterChip>
          {actors.map((a) => (
            <FilterChip key={a.id} href={q({ actor: a.id })} active={sp.actor === a.id}>
              {a.fullName}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Action">
          <span className="w-14 text-label-sm text-text-secondary">Action</span>
          <FilterChip href={q({ action: undefined })} active={!sp.action}>
            All
          </FilterChip>
          {groups.map((g) => (
            <FilterChip key={g} href={q({ action: g })} active={sp.action === g}>
              {g}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-sm">
          {sp.target && (
            <span className="text-label-sm text-on-surface">
              Target <span className="tabular">{sp.target.slice(-6)}</span>
            </span>
          )}
          {filtered && (
            <LinkButton href="/admin/audit" variant="ghost" size="sm">
              Clear all
            </LinkButton>
          )}
          <span className="tabular ml-auto text-label-sm text-text-secondary">{rows.length} entries</span>
        </div>
      </div>

      {rows.length ? (
        <div className="flex flex-col gap-xl">
          {days.map(([day, list]) => (
            <section key={day} aria-label={day}>
              <h2 className="mb-sm font-heading text-title-md text-primary">{day}</h2>
              <ul className="divide-y divide-outline rounded-xl border border-outline bg-surface-card">
                {list.map((a) => {
                  const reason = reasonOf(a.after, a.before)
                  return (
                    <li key={a.id}>
                      <details className="group">
                        <summary className="grid min-h-[56px] cursor-pointer list-none grid-cols-[minmax(0,1fr)_20px] items-center gap-x-lg gap-y-xs px-lg py-md hover:bg-surface sm:grid-cols-[90px_minmax(0,1fr)_minmax(0,200px)_20px] [&::-webkit-details-marker]:hidden">
                          <span className="tabular order-2 col-span-2 text-body-sm text-text-secondary sm:order-none sm:col-span-1">
                            {formatDateTime(a.createdAt).split(', ').at(-1)}
                          </span>
                          <span className="min-w-0">
                            <span className="block break-words font-semibold text-on-surface">
                              {a.action}
                            </span>
                            <span className="block text-body-sm text-text-secondary">
                              {a.targetType.toLowerCase().replace(/_/g, ' ')}{' '}
                              <span className="tabular">{a.targetId.slice(-6)}</span>
                            </span>
                          </span>
                          <span className="order-3 col-span-2 truncate text-body-sm text-on-surface sm:order-none sm:col-span-1">
                            {a.actor.fullName}
                          </span>
                          <ChevronDown
                            size={18}
                            className="text-text-secondary transition-transform duration-fast group-open:rotate-180 sm:order-none"
                            aria-hidden
                          />
                        </summary>
                        <div className="flex flex-col gap-md border-t border-outline bg-surface px-lg py-md">
                          <dl className="grid gap-x-lg gap-y-xs text-body-sm sm:grid-cols-[120px_minmax(0,1fr)]">
                            <dt className="text-text-secondary">Actor</dt>
                            <dd>{a.actor.fullName}</dd>
                            <dt className="text-text-secondary">Time</dt>
                            <dd className="tabular">{formatDateTime(a.createdAt)}</dd>
                            <dt className="text-text-secondary">Target</dt>
                            <dd className="tabular break-all">
                              {a.targetType.toLowerCase().replace(/_/g, ' ')} {a.targetId}
                            </dd>
                            <dt className="text-text-secondary">Reason</dt>
                            <dd className="break-words">{reason ?? 'None recorded'}</dd>
                          </dl>
                          <div className="grid gap-md md:grid-cols-2">
                            {(
                              [
                                ['Before', a.before],
                                ['After', a.after],
                              ] as const
                            ).map(([l, v]) => (
                              <div key={l} className="min-w-0">
                                <p className="text-label-sm text-text-secondary">{l}</p>
                                <pre className="tabular mt-xs max-h-[280px] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-outline bg-surface-card p-md text-body-sm">
                                  {pretty(v)}
                                </pre>
                              </div>
                            ))}
                          </div>
                          {!sp.target && (
                            <LinkButton
                              href={`/admin/audit?target=${a.targetId}`}
                              variant="secondary"
                              size="sm"
                              className="self-start"
                            >
                              Everything on this target
                            </LinkButton>
                          )}
                        </div>
                      </details>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ScrollText}
          action={
            filtered ? (
              <LinkButton href="/admin/audit" variant="secondary">
                Clear search and filters
              </LinkButton>
            ) : undefined
          }
        >
          {filtered ? 'No entries match.' : 'Nothing has been recorded yet.'}
        </EmptyState>
      )}
    </div>
  )
}
