import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { openRoleLimit, roleCounts } from '@/server/services/roles'
import { payRangeFor } from '@/server/services/matching'
import { PageHeader, EmptyState, RowList, Section } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { Toolbar, FilterChip } from '@/components/ui/Table'
import { RoleStatus, publishBlockers } from '@/components/recruiter/RoleStatus'
import { Briefcase, TriangleAlert } from '@/components/icons'
import { formatDate } from '@/lib/dates'
import { SearchBox } from '@/components/recruiter/SearchBox'

export const metadata = { title: 'Roles' }

const MODE: Record<string, string> = { ONSITE: 'Onsite', HYBRID: 'Hybrid', REMOTE: 'Remote' }
const GROUPS: { key: string; title: string; statuses: string[]; description: string }[] = [
  { key: 'OPEN', title: 'Active', statuses: ['OPEN'], description: 'In candidate decks now.' },
  {
    key: 'DRAFT',
    title: 'Drafts',
    statuses: ['DRAFT'],
    description: 'Not visible to candidates. Resume one to finish and publish it.',
  },
  {
    key: 'PAUSED',
    title: 'Paused',
    statuses: ['PAUSED'],
    description: 'Out of decks. Pending requests and chats stay open.',
  },
  { key: 'CLOSED', title: 'Closed and filled', statuses: ['CLOSED', 'FILLED'], description: '' },
]

export default async function RolesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>
}) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const sp = await searchParams
  const q = sp.q?.trim()
  const all = await db.role.count({ where: { companyId: ctx.company.id } })
  const roles = await db.role.findMany({
    where: {
      companyId: ctx.company.id,
      ...(sp.status ? { status: sp.status } : {}),
      ...(q ? { OR: [{ title: { contains: q } }, { ref: { contains: q.toUpperCase() } }] } : {}),
    },
    include: { skills: { where: { required: true }, select: { id: true } } },
    orderBy: [{ status: 'asc' }, { ref: 'asc' }],
  })
  const lim = await openRoleLimit(ctx)
  const verified = ctx.company.verificationStatus === 'VERIFIED'
  const rows = await Promise.all(roles.map(async (r) => ({ r, c: await roleCounts(r.id) })))

  const href = (status?: string) =>
    `/r/roles?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}) })}`
  const groups = GROUPS.map((g) => ({
    ...g,
    rows: rows.filter((x) => g.statuses.includes(x.r.status)),
  })).filter((g) => g.rows.length)
  const limitText = `${lim.open} of ${lim.limit === -1 ? 'unlimited' : lim.limit} open roles on ${lim.planName}`

  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Roles" actions={<LinkButton href="/r/roles/new">Create role</LinkButton>}>
        {limitText}. Every role shows its pay band to candidates.
      </PageHeader>
      {all === 0 ? (
        <EmptyState icon={Briefcase} action={<LinkButton href="/r/roles/new">Create a role</LinkButton>}>
          No roles yet. A role takes about 4 minutes and decides who appears in your deck.
        </EmptyState>
      ) : (
        <>
          <Toolbar count={`${rows.length} ${rows.length === 1 ? 'role' : 'roles'}`}>
            <SearchBox placeholder="Search title or ref" />
            <div className="flex flex-wrap gap-sm">
              <FilterChip href={href()} active={!sp.status}>
                All
              </FilterChip>
              {['OPEN', 'DRAFT', 'PAUSED', 'CLOSED'].map((s) => (
                <FilterChip key={s} href={href(s)} active={sp.status === s}>
                  {s === 'OPEN' ? 'Active' : s[0] + s.slice(1).toLowerCase()}
                </FilterChip>
              ))}
            </div>
          </Toolbar>
          {!rows.length ? (
            <EmptyState icon={Briefcase}>No roles match these filters.</EmptyState>
          ) : (
            groups.map((g) => (
              <Section
                key={g.key}
                title={`${g.title} (${g.rows.length})`}
                description={g.description || undefined}
              >
                <RowList label={g.title}>
                  {g.rows.map(({ r, c }) => {
                    const why =
                      r.status === 'DRAFT'
                        ? publishBlockers(r, { ...lim, verified, requiredSkills: r.skills.length })
                        : []
                    return (
                      <li
                        key={r.id}
                        className="flex flex-wrap items-center gap-x-xl gap-y-md px-lg py-md sm:px-xl"
                      >
                        <div className="min-w-0 flex-1 basis-[260px]">
                          <div className="flex flex-wrap items-center gap-x-md gap-y-xs">
                            <Link
                              href={`/r/roles/${r.id}`}
                              className="text-label-lg text-primary hover:underline"
                            >
                              {r.title || 'Untitled role'}
                            </Link>
                            <RoleStatus status={r.status} />
                          </div>
                          <p className="mt-[2px] text-body-sm text-text-secondary">
                            {r.ref} · {r.city || 'No city'} · {MODE[r.workMode] ?? r.workMode} ·{' '}
                            <span className="whitespace-nowrap">
                              {r.payMinMinor && r.payMaxMinor ? payRangeFor(r) : 'No pay band'}
                            </span>
                          </p>
                          {why.length > 0 ? (
                            <p className="mt-xs flex items-start gap-xs text-label-sm text-on-warning-container">
                              <TriangleAlert size={15} className="mt-[2px] shrink-0" aria-hidden />
                              <span>
                                <span className="sr-only">Publishing blocked: </span>
                                {why.join(' ')}
                              </span>
                            </p>
                          ) : r.status === 'DRAFT' ? (
                            <p className="mt-xs text-label-sm text-success">Ready to publish.</p>
                          ) : null}
                        </div>
                        {r.status !== 'DRAFT' && (
                          <dl className="tabular flex gap-lg text-label-sm text-text-secondary">
                            {(
                              [
                                ['Shortlisted', c.shortlisted],
                                ['Requested', c.requested],
                                ['Matched', c.matched],
                                ['Hired', c.hired],
                              ] as const
                            ).map(([k, n]) => (
                              <div key={k} className="flex flex-col-reverse">
                                <dt>{k}</dt>
                                <dd className="font-heading text-title-md text-primary">{n}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        <div className="flex flex-wrap items-center gap-sm">
                          {r.status === 'DRAFT' ? (
                            <>
                              <span className="text-label-sm text-text-secondary">
                                Saved {formatDate(r.updatedAt)}
                              </span>
                              <LinkButton href={`/r/roles/${r.id}/edit`} size="sm">
                                Resume draft
                              </LinkButton>
                            </>
                          ) : r.status === 'OPEN' ? (
                            <>
                              <LinkButton href={`/r/roles/${r.id}`} size="sm" variant="ghost">
                                Review
                              </LinkButton>
                              <LinkButton href={`/r/deck/${r.id}`} size="sm">
                                Open deck
                              </LinkButton>
                            </>
                          ) : (
                            <LinkButton href={`/r/roles/${r.id}`} size="sm" variant="secondary">
                              Review
                            </LinkButton>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </RowList>
              </Section>
            ))
          )}
        </>
      )}
    </div>
  )
}
