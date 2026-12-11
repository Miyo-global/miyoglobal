import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { now } from '@/server/clock'
import { db, json } from '@/server/db'
import { threadPageData } from '@/server/services/thread-page'
import { ROLE_INCLUDE, roleCardView, payRangeFor } from '@/server/services/matching'
import { ChatThread } from '@/components/domain/ChatThread'
import { RoleCard } from '@/components/domain/RoleCard'
import { CandidateRequest } from '@/components/match/CandidateRequest'
import { ThreadMenu } from '@/components/match/ThreadMenu'
import { Card, CompanyMark } from '@/components/ui/Misc'
import { TrustBadge, Overline } from '@/components/ui/Chips'
import { TimerChip } from '@/components/ui/TimerChip'
import { ArrowLeft } from '@/components/icons'
import { formatDateTime, zoneFor } from '@/lib/dates'
import { STAGE_LABEL, type Stage } from '@/lib/types'

export const metadata = { title: 'Match' }

const MODE: Record<string, string> = { ONSITE: 'onsite', HYBRID: 'hybrid', REMOTE: 'remote' }

export default async function CandidateThread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const u = await pageUser('CANDIDATE')
  const d = await threadPageData(u, id)
  const { m } = d
  const zone = zoneFor(m.candidate.country)
  const back = (
    <Link
      href={m.status === 'REQUESTED' ? '/c/matches' : '/c/matches?tab=active'}
      className="mb-3 inline-flex h-11 items-center gap-1 text-body-sm text-primary"
    >
      <ArrowLeft size={16} strokeWidth={1.5} /> Matches
    </Link>
  )
  if (m.status === 'REQUESTED') {
    const role = await db.role.findUniqueOrThrow({ where: { id: m.roleId }, include: ROLE_INCLUDE })
    const snap = json<{ payMinMinor?: number; payMaxMinor?: number }>(m.requestSnapshot, {})
    const changed =
      snap.payMaxMinor !== undefined &&
      (snap.payMaxMinor !== role.payMaxMinor || snap.payMinMinor !== role.payMinMinor)
    const card = await roleCardView(role, { at: await now() })
    return (
      <div className="space-y-4">
        {back}
        <Card className="border-brand-gold">
          <Overline>Match request</Overline>
          <div className="mt-3 flex items-start gap-3">
            <CompanyMark text={m.company.logoMonogram} />
            <div className="min-w-0">
              <p className="font-semibold text-on-surface">{m.company.displayName}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <TrustBadge tier={m.company.trustTier} tooltip={d.tierTooltip} />
                <span
                  className="text-body-sm text-text-secondary"
                  title="Share of matches where this company replied within 48 hours, last 90 days."
                >
                  Reliability{' '}
                  <span className="font-mono">
                    {m.company.reliabilityScore === null ? 'New' : `${m.company.reliabilityScore}%`}
                  </span>
                </span>
              </div>
            </div>
          </div>
          <p className="mt-4 text-body-md text-on-surface">
            {m.company.displayName} wants to talk about {m.role.title},{' '}
            {payRangeFor(
              changed ? { ...role, payMinMinor: snap.payMinMinor!, payMaxMinor: snap.payMaxMinor! } : role,
            )}
            , {m.role.city} ({MODE[m.role.workMode]}). Accept by {formatDateTime(m.respondBy, zone)} to share
            your name and contact.
          </p>
          {changed && (
            <p className="mt-1 text-body-sm text-text-secondary">
              Updated band: <span className="font-mono">{payRangeFor(role)}</span>
            </p>
          )}
          {m.note && (
            <p className="mt-3 border-l-2 border-brand-gold pl-3 text-body-md text-on-surface">
              &ldquo;{m.note}&rdquo;
            </p>
          )}
          <div className="mt-3">
            <TimerChip
              deadline={m.respondBy.toISOString()}
              serverNow={d.t.toISOString()}
              suffix=" to reply"
            />
          </div>
          <div className="mt-4">
            <CandidateRequest matchId={m.id} company={m.company.displayName} companyId={m.companyId} />
          </div>
        </Card>
        <RoleCard role={card} />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-md">
      <header className="-mx-lg -mt-xl flex items-center gap-sm border-b border-outline bg-surface-card px-md py-sm">
        <Link
          href="/c/matches?tab=active"
          aria-label="Back to matches"
          className="flex size-10 shrink-0 items-center justify-center rounded text-primary hover:bg-surface-container"
        >
          <ArrowLeft size={20} strokeWidth={1.75} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-sm">
            <h1 className="truncate font-title text-title-md font-semibold text-primary">
              {m.company.displayName}
            </h1>
            <TrustBadge tier={m.company.trustTier} tooltip={d.tierTooltip} />
          </div>
          <p className="truncate text-body-sm text-text-secondary">
            {m.role.title} · {m.status === 'ACTIVE' ? STAGE_LABEL[m.stage as Stage] : m.status.toLowerCase()}{' '}
            · Reliability{' '}
            <span className="font-mono">
              {m.company.reliabilityScore === null ? 'New' : `${m.company.reliabilityScore}%`}
            </span>
          </p>
        </div>
        <ThreadMenu
          matchId={m.id}
          side="CANDIDATE"
          targetId={m.companyId}
          targetType="COMPANY"
          canWithdraw={m.status === 'ACTIVE'}
        />
      </header>
      <ChatThread
        matchId={m.id}
        side="CANDIDATE"
        initial={d.messages}
        interviews={d.interviews}
        readOnly={d.readOnly}
        serverNow={d.t.toISOString()}
        replyBy={null}
        replyBanner={null}
        viewerZone={d.viewerZone}
        otherZone={d.otherZone}
        videoQuestions={d.videoQuestions}
        canPropose={false}
        asyncQuestions={[]}
      />
    </div>
  )
}
