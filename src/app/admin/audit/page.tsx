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
    <div>
      <PageHeader title="Audit log" kicker="Append-only" />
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
            <Th>When</Th>
            <Th>Who</Th>
            <Th>Action</Th>
            <Th>Target</Th>
            <Th>Before</Th>
            <Th>After</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <Tr key={a.id}>
              <Td className="whitespace-nowrap font-mono">{formatDateTime(a.createdAt)}</Td>
              <Td>{a.actor.fullName}</Td>
              <Td className="font-mono text-[13px]">{a.action}</Td>
              <Td className="font-mono text-[12px]">
                {a.targetType.toLowerCase()} {a.targetId.slice(-6)}
              </Td>
              <Td className="max-w-[220px] truncate font-mono text-[12px]">
                {a.before ? JSON.stringify(a.before) : ''}
              </Td>
              <Td className="max-w-[260px] truncate font-mono text-[12px]">
                {a.after ? JSON.stringify(a.after) : ''}
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={6}>No entries match.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
