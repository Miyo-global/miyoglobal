import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { db } from '@/server/db'
import { unlockBalance } from '@/server/services/ledger'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { TrustBadge } from '@/components/ui/Chips'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Companies' }

export default async function Companies() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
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
    <div className="flex flex-col gap-xl">
      <PageHeader title="Company directory">
        Manage employer verification tiers, unlock balances and subscription plans.{' '}
        <span className="font-mono">{rows.length}</span> companies.
      </PageHeader>
      <Table label="Companies">
        <thead>
          <tr>
            <Th>Company</Th>
            <Th>Market</Th>
            <Th>Verification</Th>
            <Th>Plan</Th>
            <Th num>Open roles</Th>
            <Th num>Unlocks left</Th>
            <Th num>Reliability</Th>
            <Th>Created</Th>
            <Th num>Action</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c, i) => (
            <Tr key={c.id}>
              <Td>
                <Link
                  href={`/admin/companies/${c.id}`}
                  className="font-semibold text-on-surface hover:underline"
                >
                  {c.displayName}
                </Link>
              </Td>
              <Td>{c.country === 'AE' ? 'UAE (AED)' : 'India (INR)'}</Td>
              <Td>
                <TrustBadge tier={c.trustTier} />
              </Td>
              <Td>{c.subscription?.plan.name ?? '-'}</Td>
              <Td num>
                <span className="font-mono">{extra[i].open}</span>
              </Td>
              <Td num>
                <span className="font-mono">{extra[i].unlocks}</span>
              </Td>
              <Td num>{c.reliabilityScore === null ? 'New' : `${c.reliabilityScore}%`}</Td>
              <Td>
                <span className="font-mono text-mono-sm">{formatDate(c.createdAt)}</span>
              </Td>
              <Td num>
                <Link
                  href={`/admin/companies/${c.id}`}
                  tabIndex={-1}
                  aria-hidden
                  className="text-label-md font-semibold text-primary underline"
                >
                  Manage
                </Link>
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={9}>No companies yet.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
