import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { getSetting } from '@/server/settings'
import { PageHeader } from '@/components/ui/Misc'
import { PlansEditor } from './PlansEditor'

export const metadata = { title: 'Plans' }

export default async function Plans() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const plans = await db.plan.findMany({ orderBy: { unlocksPerMonth: 'asc' } })
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Subscription and unlock pricing">
        Set UAE plan and extra-unlock prices in AED. Changes apply to new checkouts only; India INR pricing is
        fixed.
      </PageHeader>
      <PlansEditor
        plans={plans.map((p) => ({
          code: p.code,
          name: p.name,
          inr: p.priceInrMinor,
          aed: p.priceAedMinor,
          unlocks: p.unlocksPerMonth,
          roles: p.openRoles,
          seats: p.seats,
        }))}
        extraInr={Number(await getSetting('extra_unlock_inr'))}
        extraAed={Number(await getSetting('extra_unlock_aed'))}
      />
    </div>
  )
}
