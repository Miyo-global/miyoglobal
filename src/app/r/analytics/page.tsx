import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { companyAnalytics } from '@/server/services/analytics'
import { track } from '@/server/events'
import { PageHeader, Card, EmptyState, Banner, Stats, Section } from '@/components/ui/Misc'
import { FilterChip } from '@/components/ui/Table'
import { LinkButton } from '@/components/ui/Button'
import { ChartCard } from '@/components/charts/Charts'
import { ChartColumn, Lock } from '@/components/icons'

export const metadata = { title: 'Analytics' }

/** Fewer deck requests than this in 30 days and rates move a lot with each answer. */
const SPARSE = 5

export default async function RecruiterAnalytics({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const sp = await searchParams
  if (!ctx.features.analytics) {
    return (
      <div className="flex flex-col gap-xl">
        <PageHeader title="Analytics" />
        <Card className="max-w-2xl">
          <span className="grid size-11 place-items-center rounded-[14px] border border-outline bg-surface text-text-secondary">
            <Lock size={22} strokeWidth={1.8} aria-hidden />
          </span>
          <h2 className="mt-md font-heading text-h3 text-primary">Analytics are on Growth and Team.</h2>
          <p className="mt-xs text-body-md text-text-secondary">
            On those plans you see, for each role and the last 30 days:
          </p>
          <ul className="mt-sm list-disc space-y-xs pl-5 text-body-md text-on-surface">
            <li>The funnel from cards viewed to hires</li>
            <li>How quickly candidates answer and how quickly your team replies</li>
            <li>Weekly reply reliability and unlocks used</li>
          </ul>
          <LinkButton href="/r/billing?change=1" className="mt-xl">
            See plans
          </LinkButton>
        </Card>
      </div>
    )
  }
  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id },
    select: { id: true, title: true },
  })
  const a = await companyAnalytics(ctx.company.id, sp.role ?? null)
  await track('company_analytics_viewed', {}, { userId: u.id, companyId: ctx.company.id })
  const fmtH = (h: number | null) => (h === null ? 'No data' : `${Math.round(h * 10) / 10} h`)
  const step = (name: string) => a.funnel.find((f) => f.step === name)?.n ?? 0
  const requested = step('Requested')
  const sparse = !a.empty && requested < SPARSE
  const pct = (n: number, of: number) => (of ? `${Math.round((100 * n) / of)}%` : '–')
  const max = Math.max(1, ...a.funnel.map((x) => x.n))
  const roleName = roles.find((r) => r.id === sp.role)?.title

  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Hiring analytics" kicker="Last 30 days">
        {roleName ? `${roleName}. ` : 'All roles. '}Funnel conversion, reply speed and outcomes.
      </PageHeader>
      <nav aria-label="Filter by role" className="flex flex-wrap gap-sm">
        <FilterChip href="/r/analytics" active={!sp.role}>
          All roles
        </FilterChip>
        {roles.map((r) => (
          <FilterChip key={r.id} href={`/r/analytics?role=${r.id}`} active={sp.role === r.id}>
            {r.title}
          </FilterChip>
        ))}
      </nav>
      {a.empty ? (
        <EmptyState
          icon={ChartColumn}
          action={
            <LinkButton href="/r/roles" variant="secondary">
              Go to roles
            </LinkButton>
          }
        >
          No activity in the last 30 days. Figures appear once you review cards in a deck or send match
          requests.
        </EmptyState>
      ) : (
        <>
          {sparse && (
            <Banner tone="info" title="Not much data yet">
              {requested} {requested === 1 ? 'request' : 'requests'} in the last 30 days. Rates can swing a
              lot with each answer until there are more.
            </Banner>
          )}
          <Card as="section">
            <h2 className="sr-only">Response times</h2>
            <Stats
              items={[
                { label: 'Median time to first response', value: fmtH(a.medianFirstReplyHours) },
                { label: 'Median candidate reply', value: fmtH(a.medianResponseHours) },
                {
                  label: 'Acceptance rate',
                  value: a.acceptanceRate === null ? 'No data' : `${a.acceptanceRate}%`,
                },
                {
                  label: 'Replies on time (90 days)',
                  value: ctx.company.reliabilityScore === null ? 'New' : `${ctx.company.reliabilityScore}%`,
                },
              ]}
            />
          </Card>

          <div className="grid gap-xl lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
            <Section title="Hiring funnel" description="Each step as a share of the cards you viewed.">
              <div className="overflow-x-auto rounded-xl border border-outline bg-surface-card">
                <table className="w-full text-left text-body-sm">
                  <caption className="sr-only">Hiring funnel, last 30 days</caption>
                  <thead>
                    <tr className="border-b border-outline text-label-sm text-text-secondary">
                      <th scope="col" className="px-lg py-md font-semibold">
                        Step
                      </th>
                      <th scope="col" className="hidden w-[40%] px-lg py-md font-semibold sm:table-cell">
                        <span className="sr-only">Bar</span>
                      </th>
                      <th scope="col" className="px-lg py-md text-right font-semibold">
                        Count
                      </th>
                      <th scope="col" className="px-lg py-md text-right font-semibold">
                        Of cards viewed
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.funnel.map((f, i) => (
                      <tr key={f.step} className="border-b border-outline last:border-0">
                        <th
                          scope="row"
                          className="whitespace-nowrap px-lg py-md font-semibold text-on-surface"
                        >
                          {f.step}
                        </th>
                        <td className="hidden px-lg py-md sm:table-cell" aria-hidden>
                          <div className="h-2.5 min-w-[60px] rounded-full bg-surface-container">
                            <div
                              className="h-2.5 rounded-full bg-primary"
                              style={{ width: `${(f.n / max) * 100}%` }}
                            />
                          </div>
                        </td>
                        <td className="tabular px-lg py-md text-right text-on-surface">{f.n}</td>
                        <td className="tabular px-lg py-md text-right text-text-secondary">
                          {i === 0 ? '' : pct(f.n, a.funnel[0].n)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
            <Section title="Outcomes" description="Of the candidates you requested.">
              <Card>
                <dl className="divide-y divide-outline">
                  {(
                    [
                      ['Accepted your request', step('Accepted')],
                      ['Reached an interview', step('Interview')],
                      ['Hired', step('Hired')],
                    ] as const
                  ).map(([k, n]) => (
                    <div
                      key={k}
                      className="flex items-baseline justify-between gap-md py-md first:pt-0 last:pb-0"
                    >
                      <dt className="text-body-sm text-on-surface">{k}</dt>
                      <dd className="tabular text-right">
                        <span className="text-title-md text-primary">{n}</span>
                        <span className="ml-sm text-label-sm text-text-secondary">{pct(n, requested)}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>
            </Section>
          </div>

          <div className="grid gap-xl xl:grid-cols-2">
            <ChartCard
              title="Reliability by week (%)"
              rows={a.weeks.map((w) => ({ week: w.week, reliability: w.reliability }))}
              spec={{ kind: 'line', x: 'week', series: [{ key: 'reliability', label: 'Reliability' }] }}
            />
            <ChartCard
              title="Unlocks used per week"
              rows={a.weeks.map((w) => ({ week: w.week, unlocks: w.unlocks }))}
              spec={{ kind: 'bar', x: 'week', series: [{ key: 'unlocks', label: 'Unlocks' }] }}
            />
          </div>
        </>
      )}
    </div>
  )
}
