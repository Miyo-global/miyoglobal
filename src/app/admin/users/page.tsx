import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { db } from '@/server/db'
import { EmptyState, PageHeader, RowList } from '@/components/ui/Misc'
import { FilterChip, Pagination } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { Button, LinkButton } from '@/components/ui/Button'
import { ChevronRight, Search, Users as UsersIcon } from '@/components/icons'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Users' }

const ROLES: [string, string][] = [
  ['CANDIDATE', 'Candidates'],
  ['RECRUITER', 'Recruiters'],
  ['ADMIN', 'Desk'],
]
const STATUSES: [string, string][] = [
  ['ACTIVE', 'Active'],
  ['SUSPENDED', 'Suspended'],
]
const roleLabel = (r: string) => (r === 'ADMIN' ? 'Desk' : r[0] + r.slice(1).toLowerCase())

export default async function Users({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }>
}) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page ?? 1))
  const where = {
    ...(sp.role ? { role: sp.role } : {}),
    ...(sp.status ? { status: sp.status } : {}),
    ...(sp.q ? { OR: [{ fullName: { contains: sp.q } }, { email: { contains: sp.q.toLowerCase() } }] } : {}),
  }
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, orderBy: { createdAt: 'asc' }, skip: (page - 1) * 25, take: 25 }),
  ])
  const q = (o: Record<string, string | undefined>) =>
    `/admin/users?${new URLSearchParams(Object.entries({ q: sp.q, role: sp.role, status: sp.status, ...o }).filter(([, v]) => v) as [string, string][])}`
  const filtered = !!(sp.q || sp.role || sp.status)
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="User directory">
        Search candidate, recruiter and desk accounts across India and UAE. Open a person to see their
        account, activity and audit trail.
      </PageHeader>

      <div className="flex flex-col gap-md rounded-xl border border-outline bg-surface-card p-lg">
        <form role="search" action="/admin/users" className="flex flex-col gap-sm sm:flex-row">
          {sp.role && <input type="hidden" name="role" value={sp.role} />}
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search name or email</span>
            <Search
              size={18}
              strokeWidth={1.8}
              className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2 text-text-secondary"
              aria-hidden
            />
            <input
              name="q"
              type="search"
              defaultValue={sp.q ?? ''}
              placeholder="Search name or email"
              className="h-12 w-full rounded-[10px] border border-field bg-surface-card pl-[42px] pr-[14px] text-base text-on-surface placeholder:text-stone-500 hover:border-navy-500 focus:border-primary"
            />
          </label>
          <Button type="submit" variant="secondary" className="min-h-12">
            Search
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-x-lg gap-y-sm">
          <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Role">
            <span className="text-label-sm text-text-secondary">Role</span>
            <FilterChip href={q({ role: undefined, page: undefined })} active={!sp.role}>
              All
            </FilterChip>
            {ROLES.map(([r, l]) => (
              <FilterChip key={r} href={q({ role: r, page: undefined })} active={sp.role === r}>
                {l}
              </FilterChip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Status">
            <span className="text-label-sm text-text-secondary">Status</span>
            <FilterChip href={q({ status: undefined, page: undefined })} active={!sp.status}>
              Any
            </FilterChip>
            {STATUSES.map(([s, l]) => (
              <FilterChip key={s} href={q({ status: s, page: undefined })} active={sp.status === s}>
                {l}
              </FilterChip>
            ))}
          </div>
          <span className="tabular text-label-sm text-text-secondary sm:ml-auto">{total} users</span>
        </div>
      </div>

      {rows.length ? (
        <RowList label="Users">
          <li
            aria-hidden
            className="hidden px-lg py-[11px] text-label-sm font-semibold text-text-secondary md:grid md:grid-cols-[minmax(0,1fr)_110px_130px_120px_20px] md:gap-lg"
          >
            <span>Person</span>
            <span>Role</span>
            <span>Status</span>
            <span>Last active</span>
            <span />
          </li>
          {rows.map((u) => (
            <li key={u.id}>
              <Link
                href={`/admin/users/${u.id}`}
                aria-label={`Inspect ${u.fullName}`}
                className="grid grid-cols-[minmax(0,1fr)_20px] items-center gap-x-lg gap-y-xs px-lg py-md transition-colors duration-fast hover:bg-surface md:grid-cols-[minmax(0,1fr)_110px_130px_120px_20px]"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-on-surface">{u.fullName}</span>
                  <span className="block truncate text-body-sm text-text-secondary">
                    {u.email} · joined {formatDate(u.createdAt)}
                  </span>
                </span>
                <span className="hidden text-body-sm text-on-surface md:block">{roleLabel(u.role)}</span>
                <span className="hidden md:block">
                  <StatusChip tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {u.status[0] + u.status.slice(1).toLowerCase()}
                  </StatusChip>
                </span>
                <span className="tabular hidden text-body-sm text-text-secondary md:block">
                  {u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}
                </span>
                <ChevronRight size={18} className="text-text-secondary" aria-hidden />
                <span className="col-span-2 flex flex-wrap items-center gap-sm md:hidden">
                  <span className="text-body-sm text-on-surface">{roleLabel(u.role)}</span>
                  <StatusChip tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {u.status[0] + u.status.slice(1).toLowerCase()}
                  </StatusChip>
                  <span className="tabular text-body-sm text-text-secondary">
                    Last active {u.lastLoginAt ? formatDate(u.lastLoginAt) : 'never'}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </RowList>
      ) : (
        <EmptyState
          icon={UsersIcon}
          action={
            filtered ? (
              <LinkButton href="/admin/users" variant="secondary">
                Clear search and filters
              </LinkButton>
            ) : undefined
          }
        >
          {filtered ? 'No users match this search and these filters.' : 'No accounts in this workspace yet.'}
        </EmptyState>
      )}
      <Pagination page={page} total={total} hrefFor={(p) => q({ page: String(p) })} />
    </div>
  )
}
