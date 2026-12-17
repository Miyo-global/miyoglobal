import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { db } from '@/server/db'
import { unlockBalance } from '@/server/services/ledger'
import { EmptyState, PageHeader, RowList } from '@/components/ui/Misc'
import { FilterChip } from '@/components/ui/Table'
import { TrustBadge } from '@/components/ui/Chips'
import { Button, LinkButton } from '@/components/ui/Button'
import { Building2, ChevronRight, Search } from '@/components/icons'

export const metadata = { title: 'Companies' }

const MARKETS: [string, string][] = [
  ['IN', 'India'],
  ['AE', 'UAE'],
]
const STATUSES: [string, string][] = [
  ['VERIFIED', 'Verified'],
  ['PENDING', 'Submitted'],
  ['MANUAL_REVIEW', 'Manual review'],
  ['REJECTED', 'Rejected'],
  ['UNVERIFIED', 'Not submitted'],
]

export default async function Companies({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; market?: string; status?: string }>
}) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const rows = await db.company.findMany({
    where: {
      ...(sp.market ? { country: sp.market } : {}),
      ...(sp.status ? { verificationStatus: sp.status } : {}),
      ...(sp.q ? { OR: [{ displayName: { contains: sp.q } }, { legalName: { contains: sp.q } }] } : {}),
    },
    include: { subscription: { include: { plan: true } } },
    orderBy: { createdAt: 'asc' },
  })
  const extra = await Promise.all(
    rows.map(async (c) => ({
      open: await db.role.count({ where: { companyId: c.id, status: 'OPEN' } }),
      unlocks: (await unlockBalance(c.id)).total,
    })),
  )
  const q = (o: Record<string, string | undefined>) =>
    `/admin/companies?${new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][])}`
  const filtered = !!(sp.q || sp.market || sp.status)
  const cols = 'md:grid-cols-[minmax(0,1fr)_120px_110px_90px_90px_20px]'
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Company directory">
        Employers by market, verification, plan and unlock balance. Open a company to adjust unlocks, change
        its plan or revoke verification.
      </PageHeader>

      <div className="flex flex-col gap-md rounded-xl border border-outline bg-surface-card p-lg">
        <form role="search" action="/admin/companies" className="flex flex-col gap-sm sm:flex-row">
          {sp.market && <input type="hidden" name="market" value={sp.market} />}
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search company name</span>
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
              placeholder="Search company name"
              className="h-12 w-full rounded-[10px] border border-field bg-surface-card pl-[42px] pr-[14px] text-base text-on-surface placeholder:text-stone-500 hover:border-navy-500 focus:border-primary"
            />
          </label>
          <Button type="submit" variant="secondary" className="min-h-12">
            Search
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-x-lg gap-y-sm">
          <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Market">
            <span className="text-label-sm text-text-secondary">Market</span>
            <FilterChip href={q({ market: undefined })} active={!sp.market}>
              All
            </FilterChip>
            {MARKETS.map(([m, l]) => (
              <FilterChip key={m} href={q({ market: m })} active={sp.market === m}>
                {l}
              </FilterChip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Verification">
            <span className="text-label-sm text-text-secondary">Verification</span>
            <FilterChip href={q({ status: undefined })} active={!sp.status}>
              Any
            </FilterChip>
            {STATUSES.map(([s, l]) => (
              <FilterChip key={s} href={q({ status: s })} active={sp.status === s}>
                {l}
              </FilterChip>
            ))}
          </div>
          <span className="tabular text-label-sm text-text-secondary sm:ml-auto">
            <span>{rows.length}</span> companies
          </span>
        </div>
      </div>

      {rows.length ? (
        <RowList label="Companies">
          <li
            aria-hidden
            className={`hidden gap-lg px-lg py-[11px] text-label-sm font-semibold text-text-secondary md:grid ${cols}`}
          >
            <span>Company</span>
            <span>Verification</span>
            <span>Plan</span>
            <span className="text-right">Open roles</span>
            <span className="text-right">Unlocks</span>
            <span />
          </li>
          {rows.map((c, i) => {
            const meta = `${c.country === 'AE' ? 'UAE · AED' : 'India · INR'} · ${
              c.reliabilityScore === null ? 'new' : `${c.reliabilityScore}% reliable`
            }`
            return (
              <li key={c.id}>
                <Link
                  href={`/admin/companies/${c.id}`}
                  className={`grid grid-cols-[minmax(0,1fr)_20px] items-center gap-x-lg gap-y-sm px-lg py-md transition-colors duration-fast hover:bg-surface ${cols}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-on-surface">{c.displayName}</span>
                    <span className="block truncate text-body-sm text-text-secondary">{meta}</span>
                  </span>
                  <span className="hidden md:block">
                    <TrustBadge tier={c.trustTier} />
                  </span>
                  <span className="hidden text-body-sm md:block">
                    {c.subscription?.plan.name ?? 'No plan'}
                  </span>
                  <span className="tabular hidden text-right text-body-sm md:block">{extra[i].open}</span>
                  <span className="tabular hidden text-right text-body-sm md:block">{extra[i].unlocks}</span>
                  <ChevronRight size={18} className="text-text-secondary" aria-hidden />
                  <span className="col-span-2 flex flex-wrap items-center gap-sm text-body-sm text-text-secondary md:hidden">
                    <TrustBadge tier={c.trustTier} />
                    <span>{c.subscription?.plan.name ?? 'No plan'}</span>
                    <span className="tabular">
                      {extra[i].open} open · {extra[i].unlocks} unlocks
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </RowList>
      ) : (
        <EmptyState
          icon={Building2}
          action={
            filtered ? (
              <LinkButton href="/admin/companies" variant="secondary">
                Clear search and filters
              </LinkButton>
            ) : undefined
          }
        >
          {filtered ? 'No companies match this search and these filters.' : 'No companies yet.'}
        </EmptyState>
      )}
    </div>
  )
}
