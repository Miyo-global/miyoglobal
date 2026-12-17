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
import { matchStatusLabel } from '@/lib/match-status'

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
      href="/c/matches"
      className="-ml-sm inline-flex min-h-[44px] items-center gap-xs rounded-[10px] px-sm text-label-md text-text-secondary hover:bg-surface-container hover:text-primary"
    >
      <ArrowLeft size={16} strokeWidth={1.8} aria-hidden /> Matches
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
      <div className="mx-auto w-full max-w-[760px] space-y-xl">
        {back}
        <Card className="border-brand-gold">
          <Overline>Match request · waiting for your answer</Overline>
          <div className="mt-md flex items-start gap-md">
            <CompanyMark text={m.company.logoMonogram} size={48} />
            <div className="min-w-0">
              <h1 className="font-heading text-h2 text-primary">{m.company.displayName}</h1>
              <div className="mt-xs flex flex-wrap items-center gap-sm">
                <TrustBadge tier={m.company.trustTier} tooltip={d.tierTooltip} />
                <span
                  className="text-body-sm text-text-secondary"
                  title="Share of matches where this company replied within 48 hours, last 90 days."
                >
                  Reliability{' '}
                  <span className="tabular">
                    {m.company.reliabilityScore === null ? 'New' : `${m.company.reliabilityScore}%`}
                  </span>
                </span>
              </div>
            </div>
          </div>
          <p className="mt-lg text-body-lg text-on-surface">
            {m.company.displayName} wants to talk about {m.role.title},{' '}
            {payRangeFor(
              changed ? { ...role, payMinMinor: snap.payMinMinor!, payMaxMinor: snap.payMaxMinor! } : role,
            )}
            , {m.role.city} ({MODE[m.role.workMode]}). Accept by {formatDateTime(m.respondBy, zone)} to share
            your name and contact.
          </p>
          {changed && (
            <p className="mt-xs text-body-sm text-text-secondary">
              Updated band: <span>{payRangeFor(role)}</span>
            </p>
          )}
          {m.note && (
            <blockquote className="mt-lg border-l-[3px] border-brand-gold pl-lg font-heading text-title-md text-primary">
              &ldquo;{m.note}&rdquo;
            </blockquote>
          )}
          <div className="mt-lg flex flex-wrap items-center gap-sm">
            <TimerChip
              deadline={m.respondBy.toISOString()}
              serverNow={d.t.toISOString()}
              suffix=" to reply"
            />
            <span className="text-label-sm text-text-secondary">
              If you do not answer, the request expires and nothing is shared.
            </span>
          </div>
          <div className="mt-lg border-t border-outline pt-lg">
            <CandidateRequest matchId={m.id} company={m.company.displayName} companyId={m.companyId} />
          </div>
        </Card>
        <section aria-labelledby="about-role">
          <h2 id="about-role" className="mb-md font-heading text-h2 text-primary">
            About the role
          </h2>
          <RoleCard role={card} />
        </section>
      </div>
    )
  }
  const ivs = Object.values(d.interviews)
  const nextIv =
    ivs.find((iv) => iv.status === 'CONFIRMED' && iv.chosenSlot) ?? ivs.find((iv) => iv.status === 'PROPOSED')
  const stage = m.status === 'ACTIVE' ? STAGE_LABEL[m.stage as Stage] : matchStatusLabel(m)
  return (
    <div>
      <header className="mb-lg">
        {back}
        <div className="mt-xs flex flex-wrap items-start justify-between gap-md">
          <div className="flex min-w-0 items-start gap-md">
            <CompanyMark text={m.company.logoMonogram} size={44} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-sm">
                <h1 className="font-heading text-h2 text-primary">{m.company.displayName}</h1>
                <TrustBadge tier={m.company.trustTier} tooltip={d.tierTooltip} />
              </div>
              <p className="text-body-sm text-text-secondary">
                {m.role.title} · {stage}
              </p>
            </div>
          </div>
          <ThreadMenu
            matchId={m.id}
            side="CANDIDATE"
            targetId={m.companyId}
            targetType="COMPANY"
            canWithdraw={m.status === 'ACTIVE'}
            labelled
          />
        </div>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="min-w-0 rounded-xl border border-outline bg-surface-card p-md sm:p-xl">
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
        <aside aria-label="Match context" className="flex min-w-0 flex-col gap-md">
          <Card className="p-lg sm:p-lg">
            <Overline>Latest</Overline>
            <p className="mt-xs font-heading text-title-md text-primary">{stage}</p>
            {nextIv?.chosenSlot ? (
              <p className="mt-xs text-body-sm text-on-surface">
                Interview {formatDateTime(nextIv.chosenSlot, zone)}, {nextIv.durationMin} min
              </p>
            ) : nextIv ? (
              <p className="mt-xs text-body-sm text-on-surface">
                {m.company.displayName} proposed interview times. Pick one in the conversation.
              </p>
            ) : (
              <p className="mt-xs text-body-sm text-text-secondary">No interview booked yet.</p>
            )}
          </Card>
          <Card className="p-lg sm:p-lg">
            <Overline>Role</Overline>
            <p className="mt-xs font-heading text-title-md text-primary">{m.role.title}</p>
            <p className="mt-xs text-body-sm text-on-surface">
              {payRangeFor(m.role)} · {m.role.city} ({MODE[m.role.workMode]})
            </p>
            <p
              className="mt-sm text-label-sm text-text-secondary"
              title="Share of matches where this company replied within 48 hours, last 90 days."
            >
              Reliability{' '}
              <span className="tabular">
                {m.company.reliabilityScore === null ? 'New' : `${m.company.reliabilityScore}%`}
              </span>{' '}
              · replies on time in the last 90 days
            </p>
          </Card>
          {m.status === 'ACTIVE' && (
            <p className="px-xs text-label-sm text-text-secondary">
              Something wrong, or no longer interested? Use More actions to report {m.company.displayName} or
              withdraw. Withdrawing makes the chat read-only; your profile stays live.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}
