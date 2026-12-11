import Link from 'next/link'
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
    <div className="flex flex-col gap-xl">
      <header className="-mx-lg -mt-lg flex flex-wrap items-center justify-between gap-md border-b border-outline bg-surface-card px-lg py-md sm:-mx-2xl sm:-mt-2xl sm:px-xl">
        <div className="flex min-w-0 flex-wrap items-center gap-sm">
          {role && (
            <Link
              href={`/r/deck/${role.id}`}
              className="inline-flex items-center gap-xs text-label-md text-primary"
            >
              <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Back to deck
            </Link>
          )}
          <h1 className="font-headline text-title-lg text-primary">
            {v.displayName} · {v.revealed ? 'Profile' : 'Pre-match profile'}
          </h1>
          {role && (
            <span className="w-full text-body-sm text-text-secondary">
              For {role.title} (<span className="font-mono">{role.ref}</span>)
            </span>
          )}
        </div>
        {role && role.status === 'OPEN' && (
          <LinkButton href={`/r/deck/${role.id}?confirm=${c.id}`}>Request match (1 unlock)</LinkButton>
        )}
      </header>
      <ProfileView
        v={v}
        fit={card?.fit}
        worthAsking={worth}
        watermark={`Viewed by ${ctx.company.displayName} · ${formatDate(t)}`}
      />
    </div>
  )
}
