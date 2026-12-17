import { pageUser } from '@/server/auth/session'
import { currentWorkspace } from '@/server/workspace'
import { pilotFigures } from '@/server/services/pilot-payments'
import Link from 'next/link'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { adminOverview, queueTiles } from '@/server/services/analytics'
import { expireDueRecords } from '@/server/services/matching'
import { Button } from '@/components/ui/Button'
import { formatMoney } from '@/lib/money'
import { formatDateTime, formatTime, relativeAge } from '@/lib/dates'
import { cn } from '@/lib/cn'

export const metadata = { title: 'Desk' }

function delta(n: number) {
  return n === 0 ? 'No change in 7 days' : `${n > 0 ? '+' : ''}${n} in 7 days`
}

const card = 'rounded-md border border-outline bg-surface-card p-xl'

export default async function AdminHome() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  await expireDueRecords()
  const t = await now()
  const { kpis: k } = await adminOverview()
  const queues = await queueTiles()
  const events = await db.auditLog.findMany({
    include: { actor: true },
    orderBy: { createdAt: 'desc' },
    take: 5,
  })
  const live = (await currentWorkspace()) === 'LIVE'
  const pilot = live ? await pilotFigures() : null
  const net = (c: 'INR' | 'AED') => pilot?.currencies.find((x) => x.currency === c)?.net ?? 0
  const kpis: [string, string | null, string, string, boolean?][] = [
    [
      live ? 'India pilot fees received, net' : 'India test payments (month)',
      live ? 'INR · one-time, all time' : 'INR · 18% GST',
      formatMoney(live ? net('INR') : k.revenueInr, 'INR'),
      `${k.hires30} hires in 30 days`,
    ],
    [
      live ? 'UAE pilot fees received, net' : 'UAE test payments (month)',
      live ? 'AED · one-time, all time' : 'AED · 5% VAT',
      formatMoney(live ? net('AED') : k.revenueAed, 'AED'),
      `${k.openRoles} open roles`,
    ],
    [
      'Match acceptance (7d)',
      null,
      k.acceptance === null ? '-' : `${k.acceptance}%`,
      k.responseHours === null ? 'No responses yet' : `Median response ${Math.round(k.responseHours)} h`,
      true,
    ],
    ['Match requests (7d)', null, String(k.req7), delta(k.reqDelta)],
  ]
  const health: [string, string, string][] = [
    ['Verified companies', String(k.verified), 'Across India and UAE'],
    ['Published candidates', String(k.published), delta(k.publishedDelta)],
    ['Open roles', String(k.openRoles), 'Live in recruiter decks'],
    ['Hires (30 days)', String(k.hires30), 'Recorded by recruiters'],
  ]
  return (
    <div className="flex flex-col gap-2xl">
      <header className="flex flex-col justify-between gap-lg border-b border-outline pb-xl md:flex-row md:items-end">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Operational command centre</h1>
          <p className="mt-xs text-body-md text-text-secondary">
            What needs a decision today. Payments here are tests, not income.
          </p>
        </div>
        <div className="flex gap-md">
          <Link href="/admin/analytics">
            <Button variant="secondary">View analytics</Button>
          </Link>
          <Link href="/admin/verification">
            <Button>Open verification queue</Button>
          </Link>
        </div>
      </header>

      <section className="grid gap-lg sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(([label, tag, value, sub, good]) => (
          <div key={label} className={cn(card, 'flex flex-col gap-sm p-lg')}>
            <div className="flex items-start justify-between gap-sm">
              <p className="text-label-md text-text-secondary">{label}</p>
              {tag && (
                <span className="rounded-sm bg-surface-container px-sm py-[2px] font-mono text-mono-sm text-text-secondary">
                  {tag}
                </span>
              )}
            </div>
            <p className={cn('font-mono text-mono-lg', good ? 'text-success' : 'text-primary')}>{value}</p>
            <p className="text-body-sm text-text-secondary">{sub}</p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-md border border-outline bg-surface-card">
        <div className="flex items-center justify-between border-b border-outline px-xl py-lg">
          <div>
            <h2 className="font-headline text-headline-md text-primary">Waiting for a decision</h2>
            <p className="text-body-sm text-text-secondary">
              Each queue has a time it should be cleared by. Select orders belong to the person who claimed
              them.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-surface-container">
              <tr className="text-label-sm text-text-secondary">
                <th className="px-xl py-md font-semibold">Queue</th>
                <th className="px-md py-md font-semibold">Pending</th>
                <th className="px-md py-md font-semibold">Oldest</th>
                <th className="px-md py-md font-semibold">Owner</th>
                <th className="px-md py-md font-semibold">Clear by</th>
                <th className="px-xl py-md text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {queues.map((q) => (
                <tr key={q.key} className="border-t border-outline text-body-sm">
                  <td className="px-xl py-md font-semibold text-on-surface">{q.label}</td>
                  <td className="px-md py-md font-mono text-mono-md" data-testid={`queue-${q.key}`}>
                    {q.n}
                  </td>
                  <td className="px-md py-md font-mono text-mono-md text-text-secondary">
                    {q.n > 0 && q.age !== null ? relativeAge(q.age) : '-'}
                  </td>
                  <td className="px-md py-md text-on-surface">{q.n ? q.owner : '-'}</td>
                  <td className="px-md py-md">
                    {!q.n ? (
                      <span className="text-success">Clear</span>
                    ) : q.dueAt === null ? (
                      '-'
                    ) : q.dueAt < t ? (
                      <span className="font-semibold text-danger">Late since {formatDateTime(q.dueAt)}</span>
                    ) : (
                      formatDateTime(q.dueAt)
                    )}
                  </td>
                  <td className="px-xl py-md text-right">
                    <Link href={q.href} className="text-label-md font-semibold text-primary hover:underline">
                      Open queue
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-xl lg:grid-cols-2">
        <div className={card}>
          <div className="mb-lg flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-primary">Recent audit events</h2>
            <Link href="/admin/audit" className="text-label-md font-semibold text-primary hover:underline">
              Full audit log
            </Link>
          </div>
          {events.length ? (
            <ul className="flex flex-col divide-y divide-outline">
              {events.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-md py-md first:pt-0">
                  <div>
                    <p className="text-body-sm font-semibold text-on-surface">{e.action}</p>
                    <p className="text-body-sm text-text-secondary">
                      {e.targetType} · by {e.actor.fullName}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-mono-sm text-text-secondary">
                    {formatTime(e.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-sm text-text-secondary">No audit events yet.</p>
          )}
        </div>
        <div className={card}>
          <div className="mb-lg flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-primary">Market health snapshot</h2>
            <span className="text-label-sm text-text-secondary">India &amp; UAE</span>
          </div>
          <dl className="grid grid-cols-2 gap-lg">
            {health.map(([label, value, sub]) => (
              <div key={label} className="rounded border border-outline bg-surface p-lg">
                <dt className="text-label-md text-text-secondary">{label}</dt>
                <dd className="mt-xs font-mono text-mono-lg text-primary">{value}</dd>
                <dd className="text-body-sm text-text-secondary">{sub}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  )
}
