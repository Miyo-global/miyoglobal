import { pageUser } from '@/server/auth/session'
import { adminCharts, adminOverview } from '@/server/services/analytics'
import { PageHeader } from '@/components/ui/Misc'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { ChartCard } from '@/components/charts/Charts'
import { currentWorkspace } from '@/server/workspace'
import { pilotFigures } from '@/server/services/pilot-payments'
import { formatMoney } from '@/lib/money'
import type { Currency } from '@/lib/types'

export const metadata = { title: 'Analytics' }

export default async function AdminAnalytics({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>
}) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const r = Number((await searchParams).range ?? 30)
  const range = [7, 30, 90].includes(r) ? r : 30
  const d = await adminCharts(range)
  const csv = (c: string) => `/api/admin/analytics/${c}.csv?range=${range}`
  const { kpis: k } = await adminOverview()
  const live = (await currentWorkspace()) === 'LIVE'
  const pilot = live ? await pilotFigures() : null
  const kpis: [string, string, string][] = [
    ['Match acceptance (7d)', k.acceptance === null ? '-' : `${k.acceptance}%`, 'Mutual consent'],
    [
      'Median time to respond',
      k.responseHours === null ? '-' : `${Math.round(k.responseHours)} h`,
      'Within 48h candidate SLA',
    ],
    ['Match requests (7d)', String(k.req7), `${k.reqDelta >= 0 ? '+' : ''}${k.reqDelta} vs prior 7d`],
    ['Hires (30d)', String(k.hires30), `${k.openRoles} open roles`],
  ]
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title={live ? 'Pilot analytics' : 'Marketplace analytics'}>
        {live
          ? 'Real activity of verified people only. Money comes from recorded bank receipts: one-time fees, never monthly revenue, each currency on its own.'
          : 'Funnel conversion, acceptance and test payments by market. Nothing here is real income.'}
      </PageHeader>
      {pilot && (
        <section
          aria-labelledby="pilot-money"
          className="rounded-md border border-outline bg-surface-card p-lg"
        >
          <h2 id="pilot-money" className="font-title text-title-lg text-primary">
            MIYO Select pilot
          </h2>
          <p className="mt-xs text-body-sm text-text-secondary">
            {pilot.paidOrders} paid orders · {pilot.delivered} shortlists delivered · {pilot.onTime} on time
          </p>
          {!pilot.currencies.length && <p className="mt-md text-body-md">No payment recorded yet.</p>}
          <dl className="mt-md grid gap-md sm:grid-cols-2">
            {pilot.currencies.map((c) => (
              <div key={c.currency} className="rounded-sm border border-outline p-md">
                <dt className="text-label-md text-text-secondary">{c.currency}, one-time fees</dt>
                <dd className="mt-xs font-mono text-mono-md">
                  Received {formatMoney(c.received, c.currency as Currency)} · refunded{' '}
                  {formatMoney(c.refunded, c.currency as Currency)} · net{' '}
                  {formatMoney(c.net, c.currency as Currency)}
                </dd>
                <dd className="mt-xs text-body-sm text-text-secondary">
                  {c.costed
                    ? `Contribution per assignment ${formatMoney(Math.round(c.contribution / c.costed), c.currency as Currency)} over ${c.costed} costed orders, ${Math.round(c.minutes / c.costed / 6) / 10} desk hours each. Desk time is not priced in.`
                    : 'No order has its time and cost recorded yet.'}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section className="grid gap-lg sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(([label, value, sub]) => (
          <div
            key={label}
            className="flex flex-col gap-xs rounded-md border border-outline bg-surface-card p-lg"
          >
            <p className="text-label-md text-text-secondary">{label}</p>
            <p className="font-mono text-mono-lg text-primary">{value}</p>
            <p className="text-body-sm text-text-secondary">{sub}</p>
          </div>
        ))}
      </section>
      <Toolbar>
        {[7, 30, 90].map((n) => (
          <FilterChip key={n} href={`/admin/analytics?range=${n}`} active={range === n}>
            Last {n} days
          </FilterChip>
        ))}
      </Toolbar>
      <div className="grid gap-xl xl:grid-cols-2">
        <ChartCard
          title="Match requests and accepted, per day"
          rows={d.requests}
          spec={{
            kind: 'line',
            x: 'day',
            series: [
              { key: 'requested', label: 'Requested' },
              { key: 'accepted', label: 'Accepted' },
            ],
          }}
          csvHref={csv('requests')}
        />
        <ChartCard
          title="Marketplace funnel"
          rows={d.funnel}
          spec={{ kind: 'hbar', x: 'step', series: [{ key: 'n', label: 'Count' }] }}
          csvHref={csv('funnel')}
        />
        <ChartCard
          title="Pitch pipeline, per week"
          rows={d.pitches}
          spec={{
            kind: 'stack',
            x: 'week',
            series: [
              { key: 'approved', label: 'Approved' },
              { key: 'changes', label: 'Changes requested' },
              { key: 'rejected', label: 'Rejected' },
              { key: 'submitted', label: 'Waiting' },
            ],
          }}
          csvHref={csv('pitches')}
        />
        <ChartCard
          title="Verification outcomes"
          rows={d.verification}
          spec={{ kind: 'bar', x: 'kind', series: [{ key: 'n', label: 'Cases' }] }}
          csvHref={csv('verification')}
          note={
            d.queueHours !== null ? `Median hours in queue: ${Math.round(d.queueHours * 10) / 10}` : undefined
          }
        />
        {!live && (
          <>
            <ChartCard
              title="Test payments by month, INR (₹, incl. tax)"
              rows={d.revenue.map((x) => ({ month: x.month, INR: x.INR }))}
              spec={{ kind: 'bar', x: 'month', series: [{ key: 'INR', label: 'INR' }] }}
              csvHref={csv('revenue')}
            />
            <ChartCard
              title="Test payments by month, AED (incl. tax)"
              rows={d.revenue.map((x) => ({ month: x.month, AED: x.AED }))}
              spec={{ kind: 'bar', x: 'month', series: [{ key: 'AED', label: 'AED' }] }}
              csvHref={csv('revenue')}
            />
          </>
        )}
        <ChartCard
          title="Unlock usage this month by plan"
          rows={d.usage}
          spec={{
            kind: 'bar',
            x: 'plan',
            series: [
              { key: 'used', label: 'Average used' },
              { key: 'allowance', label: 'Allowance' },
            ],
          }}
          csvHref={csv('usage')}
        />
        <ChartCard
          title="Company reliability"
          rows={d.reliability}
          spec={{ kind: 'bar', x: 'bucket', series: [{ key: 'n', label: 'Companies' }] }}
          csvHref={csv('reliability')}
        />
      </div>
      {d.synthetic && <p className="text-body-sm text-text-secondary">Includes generated sample history</p>}
    </div>
  )
}
