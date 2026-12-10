import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { PageHeader } from '@/components/ui/Misc'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { Board } from './Board'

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
    name: `${m.candidate.firstName} ${m.candidate.lastName}`,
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
      <PageHeader title="Pipeline" />
      <Toolbar count={`${cards.length} in pipeline`}>
        <FilterChip href={q({ role: undefined })} active={!sp.role}>
          All roles
        </FilterChip>
        {roles.map((r) => (
          <FilterChip key={r.id} href={q({ role: r.id })} active={sp.role === r.id}>
            {r.title}
          </FilterChip>
        ))}
        <span className="mx-2 h-6 w-px bg-stone-300" aria-hidden />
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
