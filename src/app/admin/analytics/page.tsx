import { adminCharts } from '@/server/services/analytics'
import { PageHeader } from '@/components/ui/Misc'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { ChartCard } from '@/components/charts/Charts'

export const metadata = { title: 'Analytics' }

export default async function AdminAnalytics({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>
}) {
  const r = Number((await searchParams).range ?? 30)
  const range = [7, 30, 90].includes(r) ? r : 30
  const d = await adminCharts(range)
  const csv = (c: string) => `/api/admin/analytics/${c}.csv?range=${range}`
  return (
    <div className="space-y-4">
      <PageHeader title="Analytics" kicker="Overview" />
      <Toolbar>
        {[7, 30, 90].map((n) => (
          <FilterChip key={n} href={`/admin/analytics?range=${n}`} active={range === n}>
            Last {n} days
          </FilterChip>
        ))}
      </Toolbar>
      <div className="grid gap-4 xl:grid-cols-2">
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
        <ChartCard
          title="Revenue by month, INR (₹, incl. tax)"
          rows={d.revenue.map((x) => ({ month: x.month, INR: x.INR }))}
          spec={{ kind: 'bar', x: 'month', series: [{ key: 'INR', label: 'INR' }] }}
          csvHref={csv('revenue')}
        />
        <ChartCard
          title="Revenue by month, AED (incl. tax)"
          rows={d.revenue.map((x) => ({ month: x.month, AED: x.AED }))}
          spec={{ kind: 'bar', x: 'month', series: [{ key: 'AED', label: 'AED' }] }}
          csvHref={csv('revenue')}
        />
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
