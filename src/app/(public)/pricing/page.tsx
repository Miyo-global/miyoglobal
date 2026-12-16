import { db } from '@/server/db'
import { getSetting } from '@/server/settings'
import { selectFee } from '@/server/services/select'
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
      <main id="main">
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
          extra={{
            INR: Number(await getSetting('extra_unlock_inr')),
            AED: Number(await getSetting('extra_unlock_aed')),
          }}
          select={{ INR: await selectFee('INR'), AED: await selectFee('AED') }}
        />
      </main>
    </>
  )
}
