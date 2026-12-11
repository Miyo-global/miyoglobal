import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { inrPerAed } from '@/server/settings'
import { recruiterContext } from '@/server/services/company'
import { CANDIDATE_INCLUDE } from '@/server/serializers/candidate'
import { deckCardFor, ROLE_INCLUDE } from '@/server/services/matching'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty, Toolbar, FilterChip } from '@/components/ui/Table'
import { PayBandChip } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { ShortlistActions } from './ShortlistActions'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Shortlist' }

export default async function ShortlistPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const sp = await searchParams
  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id, status: { in: ['OPEN', 'DRAFT', 'PAUSED'] } },
    include: ROLE_INCLUDE,
    orderBy: { ref: 'asc' },
  })
  const swipes = await db.swipe.findMany({
    where: {
      side: 'COMPANY',
      action: 'SHORTLIST',
      role: { companyId: ctx.company.id },
      ...(sp.role ? { roleId: sp.role } : {}),
    },
    orderBy: { updatedAt: 'desc' },
  })
  const t = await now()
  const rate = await inrPerAed()
  const users = Object.fromEntries(
    (await db.user.findMany({ where: { id: { in: swipes.map((s) => s.actorUserId) } } })).map((x) => [
      x.id,
      x.fullName,
    ]),
  )
  const rows = (
    await Promise.all(
      swipes.map(async (s) => {
        const c = await db.candidateProfile.findUnique({
          where: { id: s.candidateId },
          include: CANDIDATE_INCLUDE,
        })
        const role = roles.find((r) => r.id === s.roleId)
        if (!c || !role || !['PUBLISHED', 'PAUSED'].includes(c.visibility)) return null
        return { s, role, card: await deckCardFor(c, role, t, rate, false) }
      }),
    )
  ).filter(Boolean) as {
    s: (typeof swipes)[number]
    role: (typeof roles)[number]
    card: Awaited<ReturnType<typeof deckCardFor>>
  }[]
  return (
    <div>
      <PageHeader title={`Shortlisted candidates (${rows.length})`}>
        Shortlisting is free. A match request uses 1 unlock.
      </PageHeader>
      <Toolbar count={`${rows.length} shortlisted`}>
        <FilterChip href="/r/shortlist" active={!sp.role}>
          All roles
        </FilterChip>
        {roles.map((r) => (
          <FilterChip key={r.id} href={`/r/shortlist?role=${r.id}`} active={sp.role === r.id}>
            {r.title}
          </FilterChip>
        ))}
      </Toolbar>
      <Table label="Shortlisted candidates">
        <thead>
          <tr>
            <Th>Candidate</Th>
            <Th>Role</Th>
            <Th num>Fit</Th>
            <Th>Pay band</Th>
            <Th num>Notice</Th>
            <Th>Shortlisted by</Th>
            <Th>Date</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ s, role, card }) => (
            <Tr key={s.id}>
              <Td>
                <Link
                  href={`/r/candidates/${card.candidateId}?role=${role.id}`}
                  className="font-medium text-primary underline"
                >
                  {card.displayName}
                </Link>
                <span className="block text-body-sm text-text-secondary">{card.title}</span>
              </Td>
              <Td>{role.title}</Td>
              <Td num className="text-success">
                {card.fit.total}%
              </Td>
              <Td>
                <PayBandChip band={card.fit.band} />
              </Td>
              <Td num>{card.noticeDays}d</Td>
              <Td>{users[s.actorUserId] ?? ''}</Td>
              <Td>{formatDate(s.updatedAt)}</Td>
              <Td>
                <div className="flex justify-end gap-xs">
                  <ShortlistActions
                    roleId={role.id}
                    candidateId={card.candidateId}
                    candidateName={card.displayName}
                    canShare={!!ctx.features.shareLinks}
                  />
                  {role.status === 'OPEN' && (
                    <LinkButton href={`/r/deck/${role.id}?confirm=${card.candidateId}`} size="sm">
                      Request match
                    </LinkButton>
                  )}
                </div>
              </Td>
            </Tr>
          ))}
          {!rows.length && (
            <TableEmpty cols={8}>
              Nothing shortlisted for this role. Swipe right in the deck to keep someone here.
            </TableEmpty>
          )}
        </tbody>
      </Table>
    </div>
  )
}
