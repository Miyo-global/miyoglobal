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
      <div className="space-y-4">
        <PageHeader title="Analytics" />
        <Card className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none select-none opacity-30">
            <div className="grid grid-cols-3 gap-3">
              {[60, 35, 80, 20, 45, 70].map((h, i) => (
                <div key={i} className="flex h-32 items-end rounded bg-surface-container p-2">
                  <div className="w-full rounded-sm bg-navy-500" style={{ height: `${h}%` }} />
                </div>
              ))}
            </div>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/80 p-6 text-center">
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
    <div className="space-y-4">
      <PageHeader title="Analytics" kicker="Last 30 days" />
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
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ['Acceptance rate', a.acceptanceRate === null ? '-' : `${a.acceptanceRate}%`],
              ['Median candidate response', fmtH(a.medianResponseHours)],
              ['Median first reply', fmtH(a.medianFirstReplyHours)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-md border border-outline bg-surface-card p-4">
                <dt className="text-body-sm text-text-secondary">{k}</dt>
                <dd className="font-mono text-mono-lg text-on-surface">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard
              title="Funnel"
              rows={a.funnel}
              spec={{ kind: 'hbar', x: 'step', series: [{ key: 'n', label: 'Count' }] }}
            />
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
