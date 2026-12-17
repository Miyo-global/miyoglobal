import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { payRangeFor } from '@/server/services/matching'
import { EmptyState, PageHeader, RowList } from '@/components/ui/Misc'
import { FilterChip } from '@/components/ui/Table'
import { LinkButton } from '@/components/ui/Button'
import { RoleStatus } from '@/components/recruiter/RoleStatus'
import { ActionButton } from '@/components/admin/ActionButton'
import { Briefcase } from '@/components/icons'
import { deskAllows } from '@/lib/desk-roles'

export const metadata = { title: 'Roles' }

const FILTERS: [string, string][] = [
  ['OPEN', 'Active'],
  ['PAUSED', 'Paused'],
  ['FILLED', 'Filled'],
  ['CLOSED', 'Closed'],
  ['DRAFT', 'Draft'],
]

export default async function AdminRoles({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  const me = await pageUser('ADMIN')
  const canWrite = me.workspace !== 'LIVE' || deskAllows(me.staffRole, 'roles', true)
  const sp = await searchParams
  const all = await db.role.findMany({ include: { company: true }, orderBy: { ref: 'asc' } })
  const rows = sp.status ? all.filter((r) => r.status === sp.status) : all
  const count = (s: string) => all.filter((r) => r.status === s).length
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Marketplace roles">
        Check pay band transparency and pause listings that break the rules. The company sees the reason.{' '}
        <span className="tabular">{all.length}</span> roles.
      </PageHeader>
      <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Status">
        <FilterChip href="/admin/roles" active={!sp.status}>
          All <span className="tabular ml-xs opacity-75">{all.length}</span>
        </FilterChip>
        {FILTERS.filter(([s]) => count(s) || sp.status === s).map(([s, l]) => (
          <FilterChip key={s} href={`/admin/roles?status=${s}`} active={sp.status === s}>
            {l} <span className="tabular ml-xs opacity-75">{count(s)}</span>
          </FilterChip>
        ))}
      </div>
      {rows.length ? (
        <RowList label="Roles">
          {rows.map((r) => {
            const pay = payRangeFor(r)
            return (
              <li
                key={r.id}
                className="grid gap-x-xl gap-y-sm px-lg py-md md:grid-cols-[minmax(0,1fr)_minmax(140px,190px)_110px_150px] md:items-center"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-on-surface">{r.title}</p>
                  <p className="text-body-sm text-text-secondary">
                    {r.company.displayName} · {r.city} · <span className="tabular">{r.ref}</span>
                  </p>
                  {r.adminPauseReason && (
                    <p className="mt-xs text-body-sm text-danger">Paused by desk: {r.adminPauseReason}</p>
                  )}
                </div>
                <p className="tabular text-body-sm text-on-surface">{pay}</p>
                <div>
                  <RoleStatus status={r.status} />
                </div>
                <div className="md:text-right">
                  {r.status === 'OPEN' && canWrite && (
                    <ActionButton
                      url={`/api/admin/roles/${r.id}/pause`}
                      label="Pause role"
                      variant="danger"
                      noteField="reason"
                      noteLabel="Reason (the company sees this)"
                      confirmTitle={`Review before pausing ${r.ref}`}
                      confirmText={`${r.title} at ${r.company.displayName}, ${r.city}. Pay ${pay}. The role is paused and the company cannot reopen it while the desk pause stands.`}
                      done="Role paused."
                    />
                  )}
                </div>
              </li>
            )
          })}
        </RowList>
      ) : (
        <EmptyState
          icon={Briefcase}
          action={
            sp.status ? (
              <LinkButton href="/admin/roles" variant="secondary">
                Show all roles
              </LinkButton>
            ) : undefined
          }
        >
          {sp.status ? 'No roles with this status.' : 'No roles yet.'}
        </EmptyState>
      )}
    </div>
  )
}
