import { pageUser } from '@/server/auth/session'
import { adminCharts, adminOverview } from '@/server/services/analytics'
import { Banner, Card, PageHeader, Section } from '@/components/ui/Misc'
import { FilterChip, Table, Td, Th, Tr } from '@/components/ui/Table'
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
  const m = (n: number, c: string) => formatMoney(n, c as Currency)
  return (
    <div className="flex flex-col gap-2xl">
      <PageHeader
        title={live ? 'Pilot analytics' : 'Marketplace analytics'}
        actions={
          <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Period">
            {[7, 30, 90].map((n) => (
              <FilterChip key={n} href={`/admin/analytics?range=${n}`} active={range === n}>
                Last {n} days
              </FilterChip>
            ))}
          </div>
        }
      >
        {live
          ? 'Real activity of verified people only. Money comes from recorded bank receipts: one-time fees, never monthly revenue, each currency on its own.'
          : 'Funnel conversion, acceptance and test payments by market. Nothing here is real income.'}
      </PageHeader>

      {pilot && (
        <Section
          title="MIYO Select pilot"
          description={`${pilot.paidOrders} paid orders · ${pilot.delivered} shortlists delivered · ${pilot.onTime} on time. Reversed receipts count for nothing.`}
        >
          {pilot.currencies.length ? (
            <Table label="Pilot money by currency">
              <thead>
                <tr>
                  <Th>Currency</Th>
                  <Th num>Received</Th>
                  <Th num>Refunded</Th>
                  <Th num>Net</Th>
                  <Th>Contribution per assignment</Th>
                </tr>
              </thead>
              <tbody>
                {pilot.currencies.map((c) => (
                  <Tr key={c.currency}>
                    <Td className="font-semibold">{c.currency}, one-time fees</Td>
                    <Td num>{m(c.received, c.currency)}</Td>
                    <Td num>{m(c.refunded, c.currency)}</Td>
                    <Td num className="font-semibold">
                      {m(c.net, c.currency)}
                    </Td>
                    <Td className="min-w-[240px] text-text-secondary">
                      {c.costed ? (
                        <>
                          <span className="tabular block font-semibold text-on-surface">
                            {m(Math.round(c.contribution / c.costed), c.currency)}
                          </span>
                          Over {c.costed} costed orders, {Math.round(c.minutes / c.costed / 6) / 10} desk
                          hours each. Desk time is not priced in.
                        </>
                      ) : (
                        'No order has its time and cost recorded yet.'
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <Card>
              <p className="text-body-md">No payment recorded yet.</p>
            </Card>
          )}
        </Section>
      )}

      <Section
        title="Headline figures"
        description="Fixed 7 and 30 day windows, not affected by the period control."
      >
        <Card>
          <dl className="grid grid-cols-1 gap-lg min-[420px]:grid-cols-2 xl:grid-cols-4 xl:divide-x xl:divide-outline">
            {kpis.map(([label, value, sub]) => (
              <div key={label} className="min-w-0 xl:px-xl xl:first:pl-0">
                <dt className="text-label-sm text-text-secondary">{label}</dt>
                <dd className="tabular mt-xs text-stat text-primary">{value}</dd>
                <dd className="mt-xs text-body-sm text-text-secondary">{sub}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </Section>

      <Section
        title="Activity"
        description={`Last ${range} days. Each chart can switch to a table or download as CSV.`}
      >
        <div className="grid gap-5 xl:grid-cols-2">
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
              d.queueHours !== null
                ? `Median hours in queue: ${Math.round(d.queueHours * 10) / 10}`
                : undefined
            }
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
      </Section>

      <Section title="Funnel" description={`From cards viewed to hires, last ${range} days.`}>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <ChartCard
            title="Marketplace funnel"
            rows={d.funnel}
            spec={{ kind: 'hbar', x: 'step', series: [{ key: 'n', label: 'Count' }] }}
            csvHref={csv('funnel')}
          />
          <Table label="Funnel conversion">
            <thead>
              <tr>
                <Th>Step</Th>
                <Th num>Count</Th>
                <Th num>Of previous step</Th>
              </tr>
            </thead>
            <tbody>
              {d.funnel.map((f, i) => {
                const prev = i ? d.funnel[i - 1].n : 0
                return (
                  <Tr key={f.step}>
                    <Td>{f.step}</Td>
                    <Td num>{f.n}</Td>
                    <Td num>{i === 0 ? '-' : prev ? `${Math.round((f.n / prev) * 100)}%` : '-'}</Td>
                  </Tr>
                )
              })}
            </tbody>
          </Table>
        </div>
      </Section>

      {!live && (
        <Section
          title="Sample payments"
          description="Simulated checkouts in the sample workspace, one chart per currency and never converted."
        >
          <Banner tone="warning" className="mb-5" title="Not income">
            These are test payments between fictional companies. They are never counted as revenue.
          </Banner>
          <div className="grid gap-5 xl:grid-cols-2">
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
          </div>
        </Section>
      )}
      {d.synthetic && <p className="text-body-sm text-text-secondary">Includes generated sample history</p>}
    </div>
  )
}
