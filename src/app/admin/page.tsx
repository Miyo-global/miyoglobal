import Link from 'next/link'
import { adminOverview, queueTiles } from '@/server/services/analytics'
import { expireDueRecords } from '@/server/services/matching'
import { PageHeader } from '@/components/ui/Misc'
import { formatMoney } from '@/lib/money'
import { relativeAge } from '@/lib/dates'
import { cn } from '@/lib/cn'

export const metadata = { title: 'Desk' }

function delta(n: number) {
  return n === 0 ? 'no change in 7 days' : `${n > 0 ? '+' : ''}${n} in 7 days`
}

export default async function AdminHome() {
  await expireDueRecords()
  const { kpis: k } = await adminOverview()
  const queues = await queueTiles()
  const tiles: [string, string, string?][] = [
    ['Published candidates', String(k.published), delta(k.publishedDelta)],
    ['Verified companies', String(k.verified)],
    ['Open roles', String(k.openRoles)],
    ['Match requests (7 days)', String(k.req7), delta(k.reqDelta)],
    ['Acceptance rate (7 days)', k.acceptance === null ? '-' : `${k.acceptance}%`],
    ['Median candidate response', k.responseHours === null ? '-' : `${Math.round(k.responseHours)} h`],
    ['Hires (30 days)', String(k.hires30)],
    ['Revenue this month, INR', formatMoney(k.revenueInr, 'INR')],
    ['Revenue this month, AED', formatMoney(k.revenueAed, 'AED')],
  ]
  return (
    <div className="space-y-8">
      <PageHeader title="MIYO desk" kicker="Overview" />
      <section>
        <h2 className="mb-3 font-serif text-h2 text-navy-900">Queues</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {queues.map((q) => (
            <li key={q.key}>
              <Link
                href={q.href}
                className="block rounded-lg border border-stone-200 bg-white p-4 hover:border-navy-300"
                data-testid={`queue-${q.key}`}
              >
                <p className="text-body-sm text-stone-600">{q.label}</p>
                <p className={cn('mt-1 font-mono text-h2', q.n ? 'text-ink' : 'text-success')}>
                  {q.n ? q.n : '0 · clear'}
                </p>
                {q.n > 0 && q.age !== null && (
                  <p className="text-body-sm text-stone-600">Oldest {relativeAge(q.age)}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-3 font-serif text-h2 text-navy-900">Numbers</h2>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tiles.map(([label, value, sub]) => (
            <div key={label} className="rounded-lg border border-stone-200 bg-white p-4">
              <dt className="text-body-sm text-stone-600">{label}</dt>
              <dd className="mt-1 font-mono text-mono-lg text-ink">{value}</dd>
              {sub && <dd className="text-body-sm text-stone-600">{sub}</dd>}
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
