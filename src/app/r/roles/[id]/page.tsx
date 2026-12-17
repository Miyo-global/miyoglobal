import { identityShared } from '@/server/serializers/candidate'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { inDeckCount, openRoleLimit, roleCounts } from '@/server/services/roles'
import { ROLE_INCLUDE, roleCardView } from '@/server/services/matching'
import { PageHeader, Card, Banner, RowList, Stats } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { ChevronLeft, ChevronRight, Pencil } from '@/components/icons'
import { SELECT_STATUS } from '@/lib/select-status'
import { Tabs, Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { RoleCard } from '@/components/domain/RoleCard'
import { RoleActions } from '@/components/recruiter/RoleActions'
import { RoleStatus, publishBlockers } from '@/components/recruiter/RoleStatus'
import { RevokeLink } from '@/components/recruiter/RevokeLink'
import { CompanyBanner } from '@/components/recruiter/CompanyBanner'
import { formatDate, formatDateTime } from '@/lib/dates'
import { STAGE_LABEL, type Stage } from '@/lib/types'

export const metadata = { title: 'Role' }

export default async function RoleDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { id } = await params
  const tab = (await searchParams).tab ?? 'overview'
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const r = await db.role.findFirst({ where: { id, companyId: ctx.company.id }, include: ROLE_INCLUDE })
  if (!r) notFound()
  const t = await now()
  const [counts, deck, card, hm, pending, select, liveLinks, lim] = await Promise.all([
    roleCounts(id),
    ['OPEN', 'DRAFT', 'PAUSED'].includes(r.status) ? inDeckCount(ctx, id) : Promise.resolve(0),
    roleCardView(r, { at: t }),
    db.user.findUnique({ where: { id: r.hiringManagerId } }),
    db.match.count({ where: { roleId: id, status: 'REQUESTED' } }),
    db.selectRequest.findFirst({
      where: { roleId: id, status: { not: 'CANCELLED' } },
      orderBy: { createdAt: 'desc' },
    }),
    db.shareLink.count({ where: { roleId: id, revokedAt: null, expiresAt: { gt: t } } }),
    openRoleLimit(ctx),
  ])
  const tabs = ['overview', 'shortlist', 'matches', 'share', 'activity'].map((k) => ({
    href: `/r/roles/${id}?tab=${k}`,
    label: {
      overview: 'Overview',
      shortlist: 'Shortlist',
      matches: 'Matches',
      share: 'Share links',
      activity: 'Activity',
    }[k]!,
    active: tab === k,
    count: k === 'shortlist' ? counts.shortlisted : k === 'matches' ? counts.requested : undefined,
  }))
  const verified = ctx.company.verificationStatus === 'VERIFIED'
  const why =
    r.status === 'DRAFT'
      ? publishBlockers(r, {
          ...lim,
          verified,
          requiredSkills: r.skills.filter((s) => s.required).length,
        })
      : []
  const state: Record<string, string> = {
    OPEN: `In candidate decks since ${r.publishedAt ? formatDate(r.publishedAt) : 'publishing'}. ${deck} ${deck === 1 ? 'candidate fits' : 'candidates fit'} your filters right now.`,
    DRAFT: why.length
      ? 'Candidates can’t see this role yet. Before it can be published:'
      : 'Candidates can’t see this role yet. Everything needed to publish is in place.',
    PAUSED:
      'Out of candidate decks and not counted towards your open-role limit. Pending requests and chats stay open.',
    CLOSED: `Closed${r.closedAt ? ` on ${formatDate(r.closedAt)}` : ''}. It left all decks; active chats stay open.`,
    FILLED: `Filled${r.closedAt ? ` on ${formatDate(r.closedAt)}` : ''}. Every opening is hired.`,
  }
  return (
    <div className="flex flex-col gap-xl">
      <div>
        <Link
          href="/r/roles"
          className="mb-md inline-flex min-h-[44px] items-center gap-xs text-label-md text-text-secondary hover:text-primary"
        >
          <ChevronLeft size={18} aria-hidden /> Roles
        </Link>
        <PageHeader
          title={`${r.title} (${r.ref})`}
          actions={<RoleActions id={id} status={r.status} title={r.title} pending={pending} />}
        >
          <span className="inline-flex flex-wrap items-center gap-x-md gap-y-xs">
            <RoleStatus status={r.status} />
            <span>Hiring manager: {hm?.fullName ?? 'Not set'}</span>
            <span className="tabular">
              {r.hires} of {r.openings} {r.openings === 1 ? 'opening' : 'openings'} filled
            </span>
          </span>
        </PageHeader>
      </div>
      {r.adminPauseReason && (
        <Banner tone="danger">The MIYO desk paused this role: {r.adminPauseReason}</Banner>
      )}
      {r.status === 'DRAFT' && <CompanyBanner status={ctx.company.verificationStatus} />}

      <Card as="section">
        <div className="flex flex-wrap items-start justify-between gap-lg">
          <div className="min-w-0 max-w-2xl">
            <h2 className="font-heading text-h3 text-primary">Current state</h2>
            <p className="mt-xs text-body-md text-on-surface">{state[r.status] ?? state.DRAFT}</p>
            {why.length > 0 && (
              <ul className="mt-sm list-disc space-y-xs pl-5 text-body-sm text-on-warning-container">
                {why.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </div>
          {r.status === 'DRAFT' && (
            <LinkButton href={`/r/roles/${id}/edit`} variant="secondary">
              <Pencil aria-hidden /> Finish draft
            </LinkButton>
          )}
        </div>
        <Stats
          className="mt-xl border-t border-outline pt-lg"
          items={[
            { label: 'In deck', value: deck },
            { label: 'Shortlisted', value: counts.shortlisted },
            { label: 'Requested', value: counts.requested },
            { label: 'Matched', value: counts.matched },
            { label: 'Hired', value: counts.hired },
          ]}
        />
      </Card>

      <div>
        <Tabs items={tabs} />
        {tab === 'overview' && (
          <div className="grid gap-xl lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
            <Overview r={r} />
            <aside className="flex min-w-0 flex-col gap-lg" aria-label="Role context">
              <section>
                <h2 className="mb-sm text-label-md text-text-secondary">What candidates see</h2>
                <RoleCard role={card} />
              </section>
              <Card>
                <h2 className="font-heading text-h3 text-primary">MIYO Select</h2>
                {select ? (
                  <>
                    <div className="mt-sm flex flex-wrap items-center gap-sm">
                      <StatusChip tone={SELECT_STATUS[select.status]?.[1] ?? 'neutral'}>
                        {SELECT_STATUS[select.status]?.[0] ?? select.status}
                      </StatusChip>
                      {select.dueAt && !['CLOSED', 'SHORTLIST_READY'].includes(select.status) && (
                        <span className="text-label-sm text-text-secondary">
                          Shortlist due {formatDate(select.dueAt)}
                        </span>
                      )}
                    </div>
                    <LinkButton href={`/r/select/${select.id}`} variant="secondary" full className="mt-lg">
                      Open brief
                    </LinkButton>
                  </>
                ) : (
                  <>
                    <p className="mt-xs text-body-sm text-text-secondary">
                      Our recruiters screen candidates for this role and introduce 3 to 5 who want to
                      interview.
                    </p>
                    <LinkButton href={`/r/select?role=${id}`} variant="secondary" full className="mt-lg">
                      Start a Select brief
                    </LinkButton>
                  </>
                )}
              </Card>
              <Card>
                <h2 className="font-heading text-h3 text-primary">Sharing</h2>
                <p className="mt-xs text-body-sm text-text-secondary">
                  {liveLinks
                    ? `${liveLinks} live ${liveLinks === 1 ? 'link' : 'links'}. Each shows a blind pitch and expires after 7 days.`
                    : 'Share a blind pitch with a colleague from a candidate card in the deck or shortlist.'}
                </p>
                <LinkButton
                  href={`/r/roles/${id}?tab=share`}
                  variant="ghost"
                  size="sm"
                  className="mt-sm -ml-[14px]"
                >
                  Manage share links <ChevronRight aria-hidden />
                </LinkButton>
              </Card>
            </aside>
          </div>
        )}
        {tab === 'shortlist' && <ShortlistTab roleId={id} />}
        {tab === 'matches' && <MatchesTab roleId={id} />}
        {tab === 'share' && <ShareTab roleId={id} at={t} />}
        {tab === 'activity' && <ActivityTab roleId={id} />}
      </div>
    </div>
  )
}

function Overview({
  r,
}: {
  r: {
    summary: string
    responsibilities: unknown
    mustHaves: unknown
    niceToHaves: unknown
    asyncQuestions: unknown
  }
}) {
  const groups: [string, string[]][] = [
    ['Responsibilities', json<string[]>(r.responsibilities, [])],
    ['Must-haves', json<string[]>(r.mustHaves, [])],
    ['Nice-to-haves', json<string[]>(r.niceToHaves, [])],
    ['Async video questions', json<string[]>(r.asyncQuestions, [])],
  ]
  return (
    <Card className="min-w-0">
      <h2 className="font-heading text-h3 text-primary">Role summary</h2>
      <p className="mt-xs text-body-md text-on-surface">{r.summary || 'No summary yet.'}</p>
      <div className="mt-lg divide-y divide-outline border-t border-outline">
        {groups
          .filter(([, xs]) => xs.length)
          .map(([title, xs]) => (
            <div key={title} className="py-lg last:pb-0">
              <h3 className="text-label-lg text-primary">{title}</h3>
              <ul className="mt-sm list-disc space-y-xs pl-5 text-body-md text-on-surface">
                {xs.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
      </div>
    </Card>
  )
}

async function ShortlistTab({ roleId }: { roleId: string }) {
  const rows = await db.swipe.findMany({
    where: { side: 'COMPANY', roleId, action: 'SHORTLIST' },
    include: { candidate: true },
  })
  return (
    <Table label="Shortlist">
      <thead>
        <tr>
          <Th>Candidate</Th>
          <Th num>Fit</Th>
          <Th>Shortlisted</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s) => (
          <Tr key={s.id}>
            <Td>
              <Link
                className="font-semibold text-primary hover:underline"
                href={`/r/candidates/${s.candidateId}?role=${roleId}`}
              >
                {s.candidate.firstName} {s.candidate.lastName.slice(0, 1)}.
              </Link>
            </Td>
            <Td num>{s.fitScore}</Td>
            <Td>{formatDate(s.updatedAt)}</Td>
          </Tr>
        ))}
        {!rows.length && (
          <TableEmpty cols={3}>
            Nothing shortlisted for this role. Swipe right in the deck to keep someone here.
          </TableEmpty>
        )}
      </tbody>
    </Table>
  )
}

async function MatchesTab({ roleId }: { roleId: string }) {
  const rows = await db.match.findMany({
    where: { roleId },
    include: { candidate: true },
    orderBy: { requestedAt: 'desc' },
  })
  return (
    <Table label="Matches">
      <thead>
        <tr>
          <Th>Candidate</Th>
          <Th>Status</Th>
          <Th>Stage</Th>
          <Th>Requested</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((m) => {
          const revealed = identityShared(m)
          return (
            <Tr key={m.id}>
              <Td>
                {revealed ? (
                  <Link className="font-semibold text-primary hover:underline" href={`/r/matches/${m.id}`}>
                    {m.candidate.firstName} {m.candidate.lastName}
                  </Link>
                ) : (
                  `${m.candidate.firstName} ${m.candidate.lastName.slice(0, 1)}.`
                )}
              </Td>
              <Td>
                <StatusChip
                  tone={
                    m.status === 'ACTIVE' || m.status === 'HIRED'
                      ? 'success'
                      : m.status === 'REQUESTED'
                        ? 'info'
                        : 'neutral'
                  }
                >
                  {m.status.toLowerCase()}
                </StatusChip>
              </Td>
              <Td>{revealed ? STAGE_LABEL[m.stage as Stage] : '-'}</Td>
              <Td>{formatDateTime(m.requestedAt)}</Td>
            </Tr>
          )
        })}
        {!rows.length && <TableEmpty cols={4}>No match requests for this role yet.</TableEmpty>}
      </tbody>
    </Table>
  )
}

async function ShareTab({ roleId, at }: { roleId: string; at: Date }) {
  const rows = await db.shareLink.findMany({
    where: { roleId },
    include: { candidate: true },
    orderBy: { createdAt: 'desc' },
  })
  return (
    <Table label="Share links">
      <thead>
        <tr>
          <Th>Candidate</Th>
          <Th>Link</Th>
          <Th>Expires</Th>
          <Th num>Views</Th>
          <Th>Status</Th>
          <Th>
            <span className="sr-only">Actions</span>
          </Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((l) => {
          const live = !l.revokedAt && l.expiresAt > at
          return (
            <Tr key={l.id}>
              <Td>
                {l.candidate.firstName} {l.candidate.lastName.slice(0, 1)}.
              </Td>
              <Td className="text-meta text-text-secondary">/share/{l.token.slice(0, 10)}…</Td>
              <Td>{formatDate(l.expiresAt)}</Td>
              <Td num>{l.viewCount}</Td>
              <Td>
                <StatusChip tone={live ? 'success' : 'neutral'}>
                  {l.revokedAt ? 'Turned off' : live ? 'Live' : 'Expired'}
                </StatusChip>
              </Td>
              <Td>
                {live && (
                  <RevokeLink
                    id={l.id}
                    name={`${l.candidate.firstName} ${l.candidate.lastName.slice(0, 1)}.`}
                  />
                )}
              </Td>
            </Tr>
          )
        })}
        {!rows.length && (
          <TableEmpty cols={6}>
            No share links yet. Create one from a candidate card in the deck or shortlist.
          </TableEmpty>
        )}
      </tbody>
    </Table>
  )
}

async function ActivityTab({ roleId }: { roleId: string }) {
  const rows = await db.auditLog.findMany({
    where: { targetType: 'ROLE', targetId: roleId },
    include: { actor: true },
    orderBy: { createdAt: 'desc' },
  })
  if (!rows.length)
    return (
      <p className="rounded-xl border border-outline bg-surface-card px-xl py-lg text-body-md">
        No activity yet.
      </p>
    )
  return (
    <RowList label="Activity">
      {rows.map((a) => {
        const fields =
          a.after && typeof a.after === 'object' && 'fields' in (a.after as object)
            ? ((a.after as { fields: string[] }).fields ?? [])
            : []
        const what = a.action.replace('role.', '').replace('_', ' ')
        return (
          <li key={a.id} className="flex flex-wrap items-baseline gap-x-lg gap-y-xs px-lg py-md sm:px-xl">
            <span className="tabular w-[150px] shrink-0 text-label-sm text-text-secondary">
              {formatDateTime(a.createdAt)}
            </span>
            <span className="min-w-0 flex-1 text-body-sm text-on-surface">
              <span className="font-semibold">{a.actor.fullName}</span> {what}
              {fields.length ? `: ${fields.join(', ')}` : ''}
            </span>
          </li>
        )
      })}
    </RowList>
  )
}
