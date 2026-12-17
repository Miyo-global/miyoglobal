import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty, Toolbar, FilterChip } from '@/components/ui/Table'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { formatDateTime, relativeAge } from '@/lib/dates'
import { ENTITY_LABEL, FLAG_LABEL } from '@/lib/verification-rules'

export const metadata = { title: 'Verification' }

const FILTERS: [string, string][] = [
  ['MANUAL_REVIEW,INFO_REQUESTED', 'Waiting'],
  ['AUTO_PASSED,APPROVED', 'Approved'],
  ['REJECTED', 'Rejected'],
  ['ALL', 'All'],
]

export default async function VerificationQueue({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; country?: string }>
}) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const status = sp.status ?? 'MANUAL_REVIEW,INFO_REQUESTED'
  const t = await now()
  const rows = await db.verificationCase.findMany({
    where: {
      ...(status === 'ALL' ? {} : { status: { in: status.split(',') } }),
      ...(sp.country ? { company: { country: sp.country } } : {}),
    },
    include: { company: true },
    orderBy: { submittedAt: 'asc' },
  })
  const admins = Object.fromEntries(
    (await db.user.findMany({ where: { role: 'ADMIN' } })).map((a) => [a.id, a.fullName]),
  )
  const last = await db.verificationCase.findFirst({
    where: { decidedAt: { not: null } },
    orderBy: { decidedAt: 'desc' },
  })
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Company verification queue">
        Verify India (CIN, GSTIN) and UAE (DED, free zone, MOHRE) registrations before employers publish
        roles.
      </PageHeader>
      <Toolbar count={`${rows.length} ${rows.length === 1 ? 'case' : 'cases'}`}>
        {FILTERS.map(([v, l]) => (
          <FilterChip key={v} href={`/admin/verification?status=${v}`} active={status === v}>
            {l}
          </FilterChip>
        ))}
        <FilterChip href={`/admin/verification?status=${status}&country=IN`} active={sp.country === 'IN'}>
          India
        </FilterChip>
        <FilterChip href={`/admin/verification?status=${status}&country=AE`} active={sp.country === 'AE'}>
          UAE
        </FilterChip>
      </Toolbar>
      <Table label="Verification cases">
        <thead>
          <tr>
            <Th>Case ID</Th>
            <Th>Company</Th>
            <Th>Jurisdiction</Th>
            <Th>Registry match</Th>
            <Th>Points</Th>
            <Th>Age</Th>
            <Th>Status</Th>
            <Th>Assigned</Th>
            <Th num>Action</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const flags = json<string[]>(r.redFlags, [])
            const waiting = r.status === 'MANUAL_REVIEW' || r.status === 'INFO_REQUESTED'
            return (
              <Tr key={r.id}>
                <Td>
                  <span className="font-mono text-mono-sm text-text-secondary">
                    VER-{r.id.slice(-6).toUpperCase()}
                  </span>
                </Td>
                <Td>
                  <span className="font-semibold text-on-surface">{r.company.displayName}</span>
                  <span className="mt-xs flex">
                    <TrustBadge tier={r.tierFinal ?? r.tierComputed} />
                  </span>
                </Td>
                <Td>
                  {r.company.country === 'AE' ? 'UAE' : 'India'} (
                  {ENTITY_LABEL[r.company.entityType] ?? r.company.entityType})
                </Td>
                <Td>
                  <div className="flex flex-wrap gap-xs">
                    {flags.length ? (
                      flags.map((f) => (
                        <span
                          key={f}
                          className="rounded-sm bg-warning-container px-sm py-[2px] text-label-sm text-on-warning-container"
                        >
                          {FLAG_LABEL[f] ?? f}
                        </span>
                      ))
                    ) : (
                      <span className="rounded-sm bg-success-container px-sm py-[2px] text-label-sm text-on-success-container">
                        Registry matched
                      </span>
                    )}
                  </div>
                </Td>
                <Td>
                  <span className="font-mono text-mono-md">{r.score} / 100</span>
                </Td>
                <Td>
                  <span className="block font-mono text-mono-md">
                    {relativeAge(t.getTime() - r.submittedAt.getTime())}
                  </span>
                  <span className="font-mono text-mono-sm text-text-secondary">
                    {formatDateTime(r.submittedAt)}
                  </span>
                </Td>
                <Td>
                  <StatusChip
                    tone={
                      r.status === 'MANUAL_REVIEW'
                        ? 'warning'
                        : r.status === 'REJECTED'
                          ? 'danger'
                          : r.status === 'INFO_REQUESTED'
                            ? 'info'
                            : 'success'
                    }
                  >
                    {r.status.replace('_', ' ').toLowerCase()}
                  </StatusChip>
                </Td>
                <Td>{r.decidedById ? admins[r.decidedById] : 'Unassigned'}</Td>
                <Td num>
                  <Link
                    href={`/admin/verification/${r.id}`}
                    aria-label={`Open case for ${r.company.displayName}`}
                    className={
                      waiting
                        ? 'inline-flex min-h-[32px] items-center rounded bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-secondary-navy'
                        : 'inline-flex min-h-[32px] items-center rounded border border-outline bg-surface-card px-md text-label-md font-semibold text-primary hover:bg-surface'
                    }
                  >
                    Open case
                  </Link>
                </Td>
              </Tr>
            )
          })}
          {!rows.length && (
            <TableEmpty cols={9}>
              No companies waiting.
              {last?.decidedAt
                ? ` Last case cleared ${relativeAge(t.getTime() - last.decidedAt.getTime())} by ${admins[last.decidedById ?? ''] ?? 'the desk'}.`
                : ''}
            </TableEmpty>
          )}
        </tbody>
      </Table>
    </div>
  )
}
