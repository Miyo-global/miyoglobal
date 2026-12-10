import { db } from '@/server/db'
import { getSetting } from '@/server/settings'
import { PublicHeader } from '@/components/shell/PublicShell'
import { PricingClient } from './PricingClient'

export const metadata = { title: 'Pricing' }
export const dynamic = 'force-dynamic'

export default async function Pricing() {
  const plans = await db.plan.findMany({ orderBy: { unlocksPerMonth: 'asc' } })
  const ordered = ['FREE', 'GROWTH', 'TEAM', 'ENTERPRISE']
    .map((c) => plans.find((p) => p.code === c)!)
    .filter(Boolean)
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto max-w-content px-4 pt-12 sm:px-6">
        <PricingClient
          plans={ordered.map((p) => ({
            code: p.code,
            name: p.name,
            inr: p.priceInrMinor,
            aed: p.priceAedMinor,
            unlocks: p.unlocksPerMonth,
            roles: p.openRoles,
            seats: p.seats,
            features: p.features as Record<string, boolean>,
          }))}
          extraInr={Number(await getSetting('extra_unlock_inr'))}
          extraAed={Number(await getSetting('extra_unlock_aed'))}
        />
      </main>
    </>
  )
}
