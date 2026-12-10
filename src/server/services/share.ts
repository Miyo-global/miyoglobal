import { db } from '../db'
import { now } from '../clock'
import { track } from '../events'
import { inrPerAed } from '../settings'
import { CANDIDATE_INCLUDE, assertBlind, pitchView } from '../serializers/candidate'
import { deckCardFor, ROLE_INCLUDE } from './matching'
import { formatDate } from '@/lib/dates'

export async function resolveShare(token: string) {
  const link = await db.shareLink.findUnique({
    where: { token },
    include: { role: { include: ROLE_INCLUDE } },
  })
  if (!link) return { state: 'missing' as const }
  const t = await now()
  const creator = await db.user.findUnique({ where: { id: link.createdById } })
  const by = creator?.fullName ?? 'the recruiter'
  const company = link.role.company.displayName
  if (link.revokedAt) return { state: 'revoked' as const, by, date: formatDate(link.revokedAt) }
  if (link.expiresAt <= t) return { state: 'expired' as const, by, date: formatDate(link.expiresAt) }
  const c = await db.candidateProfile.findUnique({
    where: { id: link.candidateId },
    include: CANDIDATE_INCLUDE,
  })
  if (!c || c.visibility !== 'PUBLISHED' || c.user.deletedAt) return { state: 'gone' as const, by }
  await db.shareLink.update({ where: { id: link.id }, data: { viewCount: { increment: 1 } } })
  await track('share_link_viewed', { viewCount: link.viewCount + 1 }, { companyId: link.role.companyId })
  const card = await deckCardFor(c, link.role, t, await inrPerAed(), false)
  const pub = { ...card, pitch: c.pitches[0] ? pitchView(c.pitches[0], { public: true }) : null }
  assertBlind(pub, c)
  return {
    state: 'ok' as const,
    by,
    company,
    expires: formatDate(link.expiresAt),
    role: { title: link.role.title, ref: link.role.ref },
    card: pub,
  }
}
