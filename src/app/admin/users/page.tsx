import Link from 'next/link'
import { db } from '@/server/db'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty, Toolbar, FilterChip, Pagination } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { SearchBox } from '@/components/recruiter/SearchBox'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Users' }

export default async function Users({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; page?: string }>
}) {
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page ?? 1))
  const where = {
    ...(sp.role ? { role: sp.role } : {}),
    ...(sp.q ? { OR: [{ fullName: { contains: sp.q } }, { email: { contains: sp.q.toLowerCase() } }] } : {}),
  }
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, orderBy: { createdAt: 'asc' }, skip: (page - 1) * 25, take: 25 }),
  ])
  const q = (o: Record<string, string | undefined>) =>
    `/admin/users?${new URLSearchParams(Object.entries({ q: sp.q, role: sp.role, ...o }).filter(([, v]) => v) as [string, string][])}`
  return (
    <div>
      <PageHeader title="Users" />
      <Toolbar count={`${total} users`}>
        <SearchBox placeholder="Search name or email" />
        <FilterChip href={q({ role: undefined, page: undefined })} active={!sp.role}>
          All
        </FilterChip>
        {['CANDIDATE', 'RECRUITER', 'ADMIN'].map((r) => (
          <FilterChip key={r} href={q({ role: r, page: undefined })} active={sp.role === r}>
            {r === 'ADMIN' ? 'Desk' : r[0] + r.slice(1).toLowerCase() + 's'}
          </FilterChip>
        ))}
      </Toolbar>
      <Table label="Users">
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Role</Th>
            <Th>Status</Th>
            <Th>Joined</Th>
            <Th>Last sign-in</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((u) => (
            <Tr key={u.id}>
              <Td>
                <Link href={`/admin/users/${u.id}`} className="text-navy-600 underline">
                  {u.fullName}
                </Link>
              </Td>
              <Td className="font-mono text-[13px]">{u.email}</Td>
              <Td>{u.role.toLowerCase()}</Td>
              <Td>
                <StatusChip tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
                  {u.status.toLowerCase()}
                </StatusChip>
              </Td>
              <Td>{formatDate(u.createdAt)}</Td>
              <Td>{u.lastLoginAt ? formatDate(u.lastLoginAt) : '-'}</Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={6}>No users match.</TableEmpty>}
        </tbody>
      </Table>
      <Pagination page={page} total={total} hrefFor={(p) => q({ page: String(p) })} />
    </div>
  )
}
