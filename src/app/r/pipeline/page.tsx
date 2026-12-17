import { matchName } from '@/server/serializers/candidate'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { PageHeader } from '@/components/ui/Misc'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { Board } from './Board'
import Link from 'next/link'
import { Columns3, List } from '@/components/icons'
import { cn } from '@/lib/cn'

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
  const seg = (on: boolean) =>
    cn(
      'inline-flex min-h-[40px] items-center gap-sm rounded-[8px] px-md text-label-md transition-colors duration-fast',
      on ? 'bg-surface-card text-primary shadow-1' : 'text-text-secondary hover:text-primary',
    )
  return (
    <div>
      <PageHeader
        title="Pipeline"
        actions={
          <nav
            aria-label="Pipeline view"
            className="inline-flex gap-xs rounded-[12px] bg-surface-container p-xs"
          >
            <Link
              href={q({ view: 'board' })}
              aria-current={view === 'board' ? 'page' : undefined}
              className={seg(view === 'board')}
            >
              <Columns3 size={18} strokeWidth={1.8} aria-hidden /> Board
            </Link>
            <Link
              href={q({ view: 'list' })}
              aria-current={view === 'list' ? 'page' : undefined}
              className={seg(view === 'list')}
            >
              <List size={18} strokeWidth={1.8} aria-hidden /> List
            </Link>
          </nav>
        }
      >
        Everyone who accepted and is still in play. Drag a card to another stage, or use its Move to menu with
        the keyboard. Hiring always asks you to confirm.
      </PageHeader>
      {roles.length > 1 && (
        <Toolbar>
          <FilterChip href={q({ role: undefined })} active={!sp.role}>
            All roles
          </FilterChip>
          {roles.map((r) => (
            <FilterChip key={r.id} href={q({ role: r.id })} active={sp.role === r.id}>
              {r.title}
            </FilterChip>
          ))}
        </Toolbar>
      )}
      <Board cards={cards} view={view} canMove={ctx.hasSeat} />
    </div>
  )
}
