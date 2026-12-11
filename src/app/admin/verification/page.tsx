import Link from 'next/link'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty, Toolbar, FilterChip } from '@/components/ui/Table'
import { StatusChip, TrustBadge, Chip } from '@/components/ui/Chips'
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
    <div>
      <PageHeader title="Company verification" kicker="Queue" />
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
            <Th>Company</Th>
            <Th>Country</Th>
            <Th>Type</Th>
            <Th>Submitted</Th>
            <Th num>Score</Th>
            <Th>Tier</Th>
            <Th>Red flags</Th>
            <Th>Assigned</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <Tr key={r.id}>
              <Td>
                <Link href={`/admin/verification/${r.id}`} className="font-medium text-primary underline">
                  {r.company.displayName}
                </Link>
              </Td>
              <Td>{r.company.country}</Td>
              <Td>{ENTITY_LABEL[r.company.entityType] ?? r.company.entityType}</Td>
              <Td>
                <span className="block">{relativeAge(t.getTime() - r.submittedAt.getTime())}</span>
                <span className="font-mono text-[12px] text-text-secondary">
                  {formatDateTime(r.submittedAt)}
                </span>
              </Td>
              <Td num>{r.score}</Td>
              <Td>
                <TrustBadge tier={r.tierFinal ?? r.tierComputed} />
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {json<string[]>(r.redFlags, []).map((f) => (
                    <Chip key={f} className="border-danger-container bg-danger-container text-danger">
                      {FLAG_LABEL[f] ?? f}
                    </Chip>
                  ))}
                </div>
              </Td>
              <Td>{r.decidedById ? admins[r.decidedById] : 'Unassigned'}</Td>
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
            </Tr>
          ))}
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
