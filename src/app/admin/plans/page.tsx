import { db } from '@/server/db'
import { getSetting } from '@/server/settings'
import { PageHeader } from '@/components/ui/Misc'
import { PlansEditor } from './PlansEditor'

export const metadata = { title: 'Plans' }

export default async function Plans() {
  const plans = await db.plan.findMany({ orderBy: { unlocksPerMonth: 'asc' } })
  return (
    <div>
      <PageHeader title="Plans">
        INR prices follow the live pricing page and are fixed here. AED prices and the extra-unlock price
        apply to new checkouts only.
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
