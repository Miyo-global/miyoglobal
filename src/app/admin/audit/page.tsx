import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty, Toolbar, FilterChip } from '@/components/ui/Table'
import { formatDateTime } from '@/lib/dates'

export const metadata = { title: 'Audit log' }

export default async function Audit({
  searchParams,
}: {
  searchParams: Promise<{ actor?: string; action?: string; target?: string }>
}) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const rows = await db.auditLog.findMany({
    where: {
      ...(sp.actor ? { actorUserId: sp.actor } : {}),
      ...(sp.action ? { action: { startsWith: sp.action } } : {}),
      ...(sp.target ? { targetId: sp.target } : {}),
    },
    include: { actor: true },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  const actors = await db.user.findMany({ where: { role: 'ADMIN' } })
  const groups = [
    'verification',
    'pitch',
    'assessment',
    'ledger',
    'payment',
    'user',
    'select',
    'role',
    'clock',
    'report',
  ]
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Append-only audit log">
        Every desk, moderation, payment and verification action is recorded with before and after values.
      </PageHeader>
      <Toolbar count={`${rows.length} entries`}>
        <FilterChip href="/admin/audit" active={!sp.actor && !sp.action}>
          All
        </FilterChip>
        {actors.map((a) => (
          <FilterChip key={a.id} href={`/admin/audit?actor=${a.id}`} active={sp.actor === a.id}>
            {a.fullName}
          </FilterChip>
        ))}
        {groups.map((g) => (
          <FilterChip key={g} href={`/admin/audit?action=${g}`} active={sp.action === g}>
            {g}
          </FilterChip>
        ))}
      </Toolbar>
      <Table label="Audit log">
        <thead>
          <tr>
            <Th>Timestamp</Th>
            <Th>Actor</Th>
            <Th>Action &amp; target</Th>
            <Th>Before → after</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <Tr key={a.id}>
              <Td className="whitespace-nowrap font-mono text-mono-sm">{formatDateTime(a.createdAt)}</Td>
              <Td className="whitespace-nowrap">{a.actor.fullName}</Td>
              <Td>
                <span className="font-semibold text-on-surface">{a.action}</span>
                <span className="text-text-secondary">
                  {' '}
                  · {a.targetType.toLowerCase().replace('_', ' ')}{' '}
                  <span className="font-mono text-mono-sm">{a.targetId.slice(-6)}</span>
                </span>
              </Td>
              <Td className="max-w-[420px] truncate font-mono text-mono-sm text-text-secondary">
                {a.before ? JSON.stringify(a.before) : '-'} → {a.after ? JSON.stringify(a.after) : '-'}
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={4}>No entries match.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
