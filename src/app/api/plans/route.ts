import { db } from '@/server/db'
import { ok, route } from '@/server/http'

export const GET = route(async (req) => {
  const currency = new URL(req.url).searchParams.get('currency') === 'AED' ? 'AED' : 'INR'
  const plans = await db.plan.findMany({ where: { isActive: true } })
  return ok(
    plans.map((p) => ({
      code: p.code,
      name: p.name,
      priceMinor: currency === 'INR' ? p.priceInrMinor : p.priceAedMinor,
      currency,
      unlocksPerMonth: p.unlocksPerMonth,
      openRoles: p.openRoles,
      seats: p.seats,
      features: p.features,
    })),
  )
})
