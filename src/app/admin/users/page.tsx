import { pageUser } from '@/server/auth/session'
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
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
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
    <div className="flex flex-col gap-xl">
      <PageHeader title="User directory">
        Search candidate, recruiter and desk accounts across India and UAE.
      </PageHeader>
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
            <Th>User</Th>
            <Th>Role</Th>
            <Th>Status</Th>
            <Th>Joined</Th>
            <Th>Last active</Th>
            <Th num>Action</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((u) => (
            <Tr key={u.id}>
              <Td>
                <span className="block font-semibold text-on-surface">{u.fullName}</span>
                <span className="font-mono text-mono-sm text-text-secondary">
                  USR-{u.id.slice(-4).toUpperCase()} · {u.email}
                </span>
              </Td>
              <Td className="capitalize">{u.role === 'ADMIN' ? 'Desk' : u.role.toLowerCase()}</Td>
              <Td>
                <StatusChip tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
                  {u.status[0] + u.status.slice(1).toLowerCase()}
                </StatusChip>
              </Td>
              <Td>
                <span className="font-mono text-mono-sm">{formatDate(u.createdAt)}</span>
              </Td>
              <Td>
                <span className="font-mono text-mono-sm">
                  {u.lastLoginAt ? formatDate(u.lastLoginAt) : '-'}
                </span>
              </Td>
              <Td num>
                <Link
                  href={`/admin/users/${u.id}`}
                  aria-label={`Inspect ${u.fullName}`}
                  className="text-label-md font-semibold text-primary underline"
                >
                  Inspect
                </Link>
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={6}>No users match.</TableEmpty>}
        </tbody>
      </Table>
      <Pagination page={page} total={total} hrefFor={(p) => q({ page: String(p) })} />
    </div>
  )
}
