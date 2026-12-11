import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { openRoleLimit, roleCounts } from '@/server/services/roles'
import { payRangeFor } from '@/server/services/matching'
import { PageHeader, EmptyState, Card } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { Table, Th, Td, Tr, TableEmpty, Toolbar, FilterChip } from '@/components/ui/Table'
import { RoleActions } from '@/components/recruiter/RoleActions'
import { RoleStatus } from '@/components/recruiter/RoleStatus'
import { Briefcase } from '@/components/icons'
import { formatDate } from '@/lib/dates'
import { SearchBox } from '@/components/recruiter/SearchBox'

export const metadata = { title: 'Roles' }

const MODE: Record<string, string> = { ONSITE: 'onsite', HYBRID: 'hybrid', REMOTE: 'remote' }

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
    orderBy: [{ status: 'asc' }, { ref: 'asc' }],
  })
  const lim = await openRoleLimit(ctx)
  const rows = await Promise.all(
    roles.map(async (r) => ({
      r,
      c: await roleCounts(r.id),
      pending: await db.match.count({ where: { roleId: r.id, status: 'REQUESTED' } }),
    })),
  )
  const href = (status?: string) =>
    `/r/roles?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}) })}`
  return (
    <div>
      <PageHeader title="Roles" actions={<LinkButton href="/r/roles/new">Create role</LinkButton>}>
        Manage open roles, transparent salary bands, and candidate decks.{' '}
        <span className="font-mono">{lim.open}</span> of{' '}
        <span className="font-mono">{lim.limit === -1 ? 'unlimited' : lim.limit}</span> open roles on{' '}
        {lim.planName}
      </PageHeader>
      {all === 0 ? (
        <Card>
          <EmptyState icon={Briefcase} action={<LinkButton href="/r/roles/new">Create a role</LinkButton>}>
            No roles yet. A role takes about 4 minutes and decides who appears in your deck.
          </EmptyState>
        </Card>
      ) : (
        <>
          <Toolbar count={`${rows.length} ${rows.length === 1 ? 'role' : 'roles'}`}>
            <SearchBox placeholder="Search title or ref" />
            <FilterChip href={href()} active={!sp.status}>
              All
            </FilterChip>
            {['OPEN', 'DRAFT', 'PAUSED', 'CLOSED'].map((s) => (
              <FilterChip key={s} href={href(s)} active={sp.status === s}>
                {s[0] + s.slice(1).toLowerCase()}
              </FilterChip>
            ))}
          </Toolbar>
          <Table label="Roles">
            <thead>
              <tr>
                <Th>Ref</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Pay band</Th>
                <Th num>Shortlisted</Th>
                <Th num>Requested</Th>
                <Th num>Matched</Th>
                <Th num>Hired</Th>
                <Th>Last activity</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ r, c, pending }) => (
                <Tr key={r.id}>
                  <Td className="font-mono">{r.ref}</Td>
                  <Td>
                    <Link href={`/r/roles/${r.id}`} className="font-medium text-primary underline">
                      {r.title}
                    </Link>
                    <span className="block text-body-sm text-text-secondary">
                      {r.city} ({MODE[r.workMode]})
                    </span>
                  </Td>
                  <Td>
                    <RoleStatus status={r.status} />
                  </Td>
                  <Td className="whitespace-nowrap font-mono">{payRangeFor(r)}</Td>
                  <Td num>{c.shortlisted}</Td>
                  <Td num>{c.requested}</Td>
                  <Td num>{c.matched}</Td>
                  <Td num>{c.hired}</Td>
                  <Td className="whitespace-nowrap">{formatDate(r.updatedAt)}</Td>
                  <Td>
                    <RoleActions id={r.id} status={r.status} compact title={r.title} pending={pending} />
                  </Td>
                </Tr>
              ))}
              {!rows.length && <TableEmpty cols={10}>No roles match these filters.</TableEmpty>}
            </tbody>
          </Table>
        </>
      )}
    </div>
  )
}
