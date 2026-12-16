import { matchName } from '@/server/serializers/candidate'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { PageHeader } from '@/components/ui/Misc'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { Board } from './Board'
import { STAGES, STAGE_LABEL } from '@/lib/types'

export const metadata = { title: 'Pipeline' }

export default async function Pipeline({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; view?: string }>
}) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const sp = await searchParams
  const t = await now()
  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id, matches: { some: { acceptedAt: { not: null } } } },
    select: { id: true, title: true },
  })
  const rows = await db.match.findMany({
    where: {
      companyId: ctx.company.id,
      acceptedAt: { not: null },
      status: { in: ['ACTIVE', 'HIRED'] },
      ...(sp.role ? { roleId: sp.role } : {}),
    },
    include: {
      candidate: true,
      role: true,
      events: { orderBy: { createdAt: 'desc' }, take: 1 },
      interviews: true,
    },
  })
  const cards = rows.map((m) => ({
    id: m.id,
    name: matchName(m),
    role: m.role.title,
    stage: m.stage,
    fit: m.fitScore,
    days: Math.max(
      0,
      Math.floor((t.getTime() - (m.events[0]?.createdAt ?? m.acceptedAt!).getTime()) / 864e5),
    ),
    hadInterview: m.interviews.some((iv) => ['CONFIRMED', 'DONE'].includes(iv.status)),
  }))
  const view = sp.view === 'list' ? 'list' : 'board'
  const q = (o: Record<string, string | undefined>) =>
    `/r/pipeline?${new URLSearchParams(Object.entries({ role: sp.role, view, ...o }).filter(([, v]) => v) as [string, string][])}`
  return (
    <div>
      <PageHeader title="Hiring pipeline" />
      <section className="mb-xl flex flex-col gap-md rounded-md border border-outline bg-surface-card p-lg">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div>
            <h2 className="text-title-md text-primary">Stage conversion</h2>
            <p className="text-body-sm text-text-secondary">
              Share of active matches that reached each stage
            </p>
          </div>
          <span className="font-mono text-mono-sm text-success">{cards.length} in pipeline</span>
        </div>
        <div className="grid grid-cols-2 gap-md sm:grid-cols-3 lg:grid-cols-6">
          {STAGES.map((st, i) => {
            const reached = cards.filter((c) => (STAGES as readonly string[]).indexOf(c.stage) >= i).length
            const pct = cards.length ? Math.round((reached / cards.length) * 100) : 0
            return (
              <div key={st} className="flex flex-col gap-xs">
                <div className="h-1.5 rounded-full bg-surface-container">
                  <div
                    className={`h-1.5 rounded-full ${st === 'OFFER' ? 'bg-brand-gold' : st === 'HIRED' ? 'bg-success' : 'bg-primary'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-label-sm">
                  <span>{STAGE_LABEL[st]}</span>
                  <span className="font-mono text-text-secondary">{pct}%</span>
                </div>
              </div>
            )
          })}
        </div>
      </section>
      <Toolbar count={`${cards.length} in pipeline`}>
        <FilterChip href={q({ role: undefined })} active={!sp.role}>
          All roles
        </FilterChip>
        {roles.map((r) => (
          <FilterChip key={r.id} href={q({ role: r.id })} active={sp.role === r.id}>
            {r.title}
          </FilterChip>
        ))}
        <span className="mx-sm h-6 w-px bg-outline" aria-hidden />
        <FilterChip href={q({ view: 'board' })} active={view === 'board'}>
          Board
        </FilterChip>
        <FilterChip href={q({ view: 'list' })} active={view === 'list'}>
          List
        </FilterChip>
      </Toolbar>
      <Board cards={cards} view={view} canMove={ctx.hasSeat} />
    </div>
  )
}
