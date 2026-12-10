import Link from 'next/link'
import { db } from '@/server/db'
import { unlockBalance } from '@/server/services/ledger'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty, Toolbar } from '@/components/ui/Table'
import { TrustBadge } from '@/components/ui/Chips'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Companies' }

export default async function Companies() {
  const rows = await db.company.findMany({
    include: { subscription: { include: { plan: true } } },
    orderBy: { createdAt: 'asc' },
  })
  const extra = await Promise.all(
    rows.map(async (c) => ({
      open: await db.role.count({ where: { companyId: c.id, status: 'OPEN' } }),
      unlocks: (await unlockBalance(c.id)).total,
    })),
  )
  return (
    <div>
      <PageHeader title="Companies" />
      <Toolbar count={`${rows.length} companies`} />
      <Table label="Companies">
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Country</Th>
            <Th>Tier</Th>
            <Th>Plan</Th>
            <Th num>Open roles</Th>
            <Th num>Unlocks left</Th>
            <Th num>Reliability</Th>
            <Th>Created</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c, i) => (
            <Tr key={c.id}>
              <Td>
                <Link href={`/admin/companies/${c.id}`} className="text-navy-600 underline">
                  {c.displayName}
                </Link>
              </Td>
              <Td>{c.country}</Td>
              <Td>
                <TrustBadge tier={c.trustTier} />
              </Td>
              <Td>{c.subscription?.plan.name ?? '-'}</Td>
              <Td num>{extra[i].open}</Td>
              <Td num>{extra[i].unlocks}</Td>
              <Td num>{c.reliabilityScore === null ? 'New' : `${c.reliabilityScore}%`}</Td>
              <Td>{formatDate(c.createdAt)}</Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={8}>No companies yet.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
