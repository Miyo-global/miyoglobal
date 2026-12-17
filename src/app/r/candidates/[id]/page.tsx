import { ArrowLeft } from '@/components/icons'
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
import { StatusChip } from '@/components/ui/Chips'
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
  const canRequest = !!role && role.status === 'OPEN'
  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-wrap items-center gap-x-lg gap-y-sm">
        {role && (
          <LinkButton href={`/r/deck/${role.id}`} variant="ghost" size="sm">
            <ArrowLeft aria-hidden /> Back to deck
          </LinkButton>
        )}
        <p className="flex flex-wrap items-center gap-sm text-body-sm text-text-secondary">
          <StatusChip tone={v.revealed ? 'success' : 'neutral'}>
            {v.revealed ? 'Profile' : 'Pre-match profile'}
          </StatusChip>
          {role && (
            <span>
              For {role.title} (<span className="tabular">{role.ref}</span>)
            </span>
          )}
        </p>
      </div>
      <ProfileView
        v={v}
        fit={card?.fit}
        worthAsking={worth}
        watermark={`Viewed by ${ctx.company.displayName} · ${formatDate(t)}`}
        aside={
          <section className="rounded-xl border border-outline bg-surface-card p-lg">
            <h2 className="font-heading text-title-md text-primary">What you can do</h2>
            {canRequest ? (
              <>
                <p className="mt-xs text-body-sm text-text-secondary">
                  Viewing is free. A match request uses 1 unlock, only after you confirm it. {v.firstName}{' '}
                  then decides whether to share their name and contact details.
                </p>
                <div className="mt-md flex flex-wrap gap-sm">
                  <LinkButton href={`/r/deck/${role!.id}?confirm=${c.id}`}>
                    Request match (1 unlock)
                  </LinkButton>
                </div>
              </>
            ) : (
              <p className="mt-xs text-body-sm text-text-secondary">
                {role
                  ? 'This role is not open, so you cannot send a match request from it.'
                  : 'Open a role to request a match with this candidate.'}
              </p>
            )}
          </section>
        }
      />
    </div>
  )
}
