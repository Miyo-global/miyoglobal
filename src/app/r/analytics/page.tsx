import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { companyAnalytics } from '@/server/services/analytics'
import { track } from '@/server/events'
import { PageHeader, Card, EmptyState } from '@/components/ui/Misc'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { LinkButton } from '@/components/ui/Button'
import { ChartCard } from '@/components/charts/Charts'
import { ChartColumn, Lock } from '@/components/icons'

export const metadata = { title: 'Analytics' }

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
        <Card className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none select-none opacity-30">
            <div className="grid grid-cols-3 gap-3">
              {[60, 35, 80, 20, 45, 70].map((h, i) => (
                <div key={i} className="flex h-32 items-end rounded bg-surface-container p-2">
                  <div className="w-full rounded-sm bg-info" style={{ height: `${h}%` }} />
                </div>
              ))}
            </div>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-card/80 p-6 text-center">
            <Lock size={32} strokeWidth={1.5} className="text-text-secondary" aria-hidden />
            <p className="text-body-md text-on-surface">Analytics are on Growth and Team.</p>
            <LinkButton href="/r/billing?change=1">See plans</LinkButton>
          </div>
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
  const fmtH = (h: number | null) => (h === null ? '-' : `${Math.round(h * 10) / 10} h`)
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Hiring analytics" kicker="Last 30 days">
        Funnel conversion, SLA response speed and reliability across your roles.
      </PageHeader>
      <Toolbar>
        <FilterChip href="/r/analytics" active={!sp.role}>
          All roles
        </FilterChip>
        {roles.map((r) => (
          <FilterChip key={r.id} href={`/r/analytics?role=${r.id}`} active={sp.role === r.id}>
            {r.title}
          </FilterChip>
        ))}
      </Toolbar>
      {a.empty ? (
        <Card>
          <EmptyState icon={ChartColumn}>No activity in the last 30 days.</EmptyState>
        </Card>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-lg sm:grid-cols-2 lg:grid-cols-4">
            {[
              [
                'Acceptance rate',
                a.acceptanceRate === null ? '-' : `${a.acceptanceRate}%`,
                'Of match requests',
              ],
              ['Median candidate reply', fmtH(a.medianResponseHours), '48h accept window'],
              ['Median first reply', fmtH(a.medianFirstReplyHours), 'Protects reliability'],
              [
                'Reliability',
                ctx.company.reliabilityScore === null ? 'New' : `${ctx.company.reliabilityScore}%`,
                `${ctx.company.trustTier === 'TRUSTED' ? 'Trusted' : ctx.company.trustTier === 'VERIFIED' ? 'Verified' : 'Basic'} tier`,
              ],
            ].map(([k, v, note]) => (
              <div
                key={k}
                className="flex flex-col gap-xs rounded-md border border-outline bg-surface-card p-lg"
              >
                <dt className="text-label-sm text-text-secondary">{k}</dt>
                <dd className="font-mono text-headline-md tabular-nums text-primary">{v}</dd>
                <dd className="text-label-sm text-success">{note}</dd>
              </div>
            ))}
          </dl>
          <section className="flex flex-col gap-md rounded-md border border-outline bg-surface-card p-xl">
            <h2 className="text-title-md text-primary">Hiring funnel</h2>
            <dl className="flex flex-col gap-sm">
              {a.funnel.map((f, i) => {
                const max = Math.max(1, ...a.funnel.map((x) => x.n))
                const tone = ['bg-primary', 'bg-info', 'bg-success', 'bg-brand-gold'][i % 4]
                return (
                  <div
                    key={f.step}
                    className="grid grid-cols-[120px_1fr_40px] items-center gap-md text-body-sm"
                  >
                    <dt>{f.step}</dt>
                    <dd className="h-2.5 rounded-full bg-surface-container">
                      <div
                        className={`h-2.5 rounded-full ${tone}`}
                        style={{ width: `${(f.n / max) * 100}%` }}
                      />
                    </dd>
                    <dd className="text-right font-mono tabular-nums">{f.n}</dd>
                  </div>
                )
              })}
            </dl>
          </section>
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
