import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { inrPerAed } from '@/server/settings'
import { recruiterContext } from '@/server/services/company'
import { loadCandidate, assertBlind } from '@/server/serializers/candidate'
import { deckCardFor, ROLE_INCLUDE } from '@/server/services/matching'
import { ProfileView } from '@/components/domain/ProfileView'
import { LinkButton } from '@/components/ui/Button'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Candidate' }

export default async function CandidateForRecruiter({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ role?: string }>
}) {
  const { id } = await params
  const sp = await searchParams
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const c = await loadCandidate(id)
  const blocked = c
    ? await db.blockedCompany.findFirst({ where: { candidateId: id, companyId: ctx.company.id } })
    : null
  if (!c || blocked || !['PUBLISHED', 'PAUSED'].includes(c.visibility)) notFound()
  const accepted = await db.match.findFirst({
    where: { candidateId: id, companyId: ctx.company.id, acceptedAt: { not: null } },
  })
  if (accepted) redirect(`/r/matches/${accepted.id}`)
  const role = sp.role
    ? await db.role.findFirst({ where: { id: sp.role, companyId: ctx.company.id }, include: ROLE_INCLUDE })
    : await db.role.findFirst({ where: { companyId: ctx.company.id, status: 'OPEN' }, include: ROLE_INCLUDE })
  const t = await now()
  const card = role ? await deckCardFor(c, role, t, await inrPerAed(), false) : null
  const v = assertBlind(
    card ?? (await import('@/server/serializers/candidate')).toCandidateView(c, { revealed: false, at: t }),
    c,
  )
  const worth: string[] = []
  if (role && card) {
    for (const rs of role.skills.filter((s) => s.required)) {
      const cs = c.skills.find((s) => s.skillId === rs.skillId)
      if (!cs) worth.push(`${rs.skill.name} is not on the profile`)
      else if (cs.verifiedBy === 'NONE') worth.push(`${rs.skill.name} is self-declared, not verified`)
    }
    if (c.noticePeriodDays > role.noticeMaxDays)
      worth.push(`Notice is ${c.noticePeriodDays} days; the role allows ${role.noticeMaxDays}`)
    if (card.fit.band === 'STRETCH') worth.push('Pay ask is slightly above the band')
    if (card.fit.band === 'OUT_OF_BAND') worth.push('Pay ask is above the band')
  }
  return (
    <div className="space-y-4 pb-24">
      {role && (
        <p className="text-body-sm text-text-secondary">
          For {role.title} (<span className="font-mono">{role.ref}</span>)
        </p>
      )}
      <ProfileView
        v={v}
        fit={card?.fit}
        worthAsking={worth}
        watermark={`Viewed by ${ctx.company.displayName} · ${formatDate(t)}`}
      />
      {role && role.status === 'OPEN' && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-outline bg-surface p-3 md:left-16 lg:left-60">
          <div className="mx-auto flex max-w-content justify-end gap-2 px-4">
            <LinkButton href={`/r/deck/${role.id}`} variant="secondary">
              Back to deck
            </LinkButton>
            <LinkButton href={`/r/deck/${role.id}?confirm=${c.id}`} variant="accent">
              Request match
            </LinkButton>
          </div>
        </div>
      )}
    </div>
  )
}
