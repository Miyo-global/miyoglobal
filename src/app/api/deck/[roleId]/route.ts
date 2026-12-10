import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { buildDeck } from '@/server/services/matching'
import { unlockBalance } from '@/server/services/ledger'
import { parseFilters } from '@/lib/schemas/deck'

export const GET = route<{ roleId: string }>(async (req, { roleId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const sp = new URL(req.url).searchParams
  const cursor = Number(sp.get('cursor') ?? 0) || 0
  const limit = Math.min(100, Number(sp.get('limit') ?? 10) || 10)
  const deck = await buildDeck(ctx, roleId, parseFilters(sp.get('filters')))
  const page = deck.cards.slice(cursor, cursor + limit)
  return ok({
    cards: page,
    nextCursor: cursor + limit < deck.cards.length ? cursor + limit : null,
    total: deck.cards.length,
    hiddenByFilters: deck.hiddenByFilters,
    unlocks: await unlockBalance(ctx.company.id),
  })
})
