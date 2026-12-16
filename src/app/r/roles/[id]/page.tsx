import { identityShared } from '@/server/serializers/candidate'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { inDeckCount, roleCounts } from '@/server/services/roles'
import { ROLE_INCLUDE, roleCardView } from '@/server/services/matching'
import { PageHeader, Card, Banner } from '@/components/ui/Misc'
import { Tabs, Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { RoleCard } from '@/components/domain/RoleCard'
import { RoleActions } from '@/components/recruiter/RoleActions'
import { RoleStatus } from '@/components/recruiter/RoleStatus'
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
  const [counts, deck, card, hm, pending] = await Promise.all([
    roleCounts(id),
    ['OPEN', 'DRAFT', 'PAUSED'].includes(r.status) ? inDeckCount(ctx, id) : Promise.resolve(0),
    roleCardView(r, { at: t }),
    db.user.findUnique({ where: { id: r.hiringManagerId } }),
    db.match.count({ where: { roleId: id, status: 'REQUESTED' } }),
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
  }))
  const funnel: [string, number][] = [
    ['In deck', deck],
    ['Shortlisted', counts.shortlisted],
    ['Requested', counts.requested],
    ['Matched', counts.matched],
    ['Hired', counts.hired],
  ]
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader
        title={`${r.title} (${r.ref})`}
        actions={<RoleActions id={id} status={r.status} title={r.title} pending={pending} />}
      >
        <span className="inline-flex items-center gap-2">
          <RoleStatus status={r.status} /> Hiring manager: {hm?.fullName ?? 'Not set'}
        </span>
      </PageHeader>
      {r.adminPauseReason && (
        <Banner tone="danger">The MIYO desk paused this role: {r.adminPauseReason}</Banner>
      )}
      {r.status === 'DRAFT' && <CompanyBanner status={ctx.company.verificationStatus} />}
      <Tabs items={tabs} />
      <dl className="grid grid-cols-2 gap-lg sm:grid-cols-5">
        {funnel.map(([k, n]) => (
          <div key={k} className="flex flex-col gap-xs rounded-md border border-outline bg-surface-card p-lg">
            <dt className="text-label-sm text-text-secondary">{k}</dt>
            <dd className="font-mono text-headline-md tabular-nums text-primary">{n}</dd>
          </div>
        ))}
      </dl>
      {tab === 'overview' && <Overview card={card} r={r} />}
      {tab === 'shortlist' && <ShortlistTab roleId={id} />}
      {tab === 'matches' && <MatchesTab roleId={id} />}
      {tab === 'share' && <ShareTab roleId={id} at={t} />}
      {tab === 'activity' && <ActivityTab roleId={id} />}
    </div>
  )
}

function Overview({
  card,
  r,
}: {
  card: Awaited<ReturnType<typeof roleCardView>>
  r: {
    responsibilities: unknown
    mustHaves: unknown
    niceToHaves: unknown
    asyncQuestions: unknown
    openings: number
    hires: number
  }
}) {
  const list = (title: string, xs: string[]) =>
    xs.length ? (
      <div>
        <h3 className="text-title-md text-primary">{title}</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm text-on-surface">
          {xs.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
    ) : null
  return (
    <div className="grid gap-xl lg:grid-cols-[400px_1fr]">
      <RoleCard role={card} />
      <Card className="space-y-4">
        <p className="text-body-sm text-text-secondary">
          Openings <span className="font-mono">{r.openings}</span> · hired{' '}
          <span className="font-mono">{r.hires}</span>
        </p>
        {list('Responsibilities', json<string[]>(r.responsibilities, []))}
        {list('Must-haves', json<string[]>(r.mustHaves, []))}
        {list('Nice-to-haves', json<string[]>(r.niceToHaves, []))}
        {list('Async video questions', json<string[]>(r.asyncQuestions, []))}
      </Card>
    </div>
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
              <Link className="text-primary underline" href={`/r/candidates/${s.candidateId}?role=${roleId}`}>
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
                  <Link className="text-primary underline" href={`/r/matches/${m.id}`}>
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
              <Td className="font-mono">{formatDateTime(m.requestedAt)}</Td>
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
              <Td className="font-mono text-[12px]">/share/{l.token.slice(0, 10)}…</Td>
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
  return (
    <Card>
      <ul className="space-y-2 text-body-sm">
        {rows.map((a) => (
          <li key={a.id}>
            <span className="font-mono text-text-secondary">{formatDateTime(a.createdAt)}</span> ·{' '}
            {a.actor.fullName} · {a.action.replace('role.', '').replace('_', ' ')}
            {a.after && typeof a.after === 'object' && 'fields' in (a.after as object)
              ? `: ${((a.after as { fields: string[] }).fields ?? []).join(', ')}`
              : ''}
          </li>
        ))}
        {!rows.length && <li className="text-on-surface">No activity yet.</li>}
      </ul>
    </Card>
  )
}
