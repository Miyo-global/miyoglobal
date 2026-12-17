import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { inrPerAed } from '@/server/settings'
import { recruiterContext } from '@/server/services/company'
import { CANDIDATE_INCLUDE } from '@/server/serializers/candidate'
import { deckCardFor, payRangeFor, ROLE_INCLUDE } from '@/server/services/matching'
import { ArrowRight, Bookmark, Check, Layers } from '@/components/icons'
import { EmptyState, Monogram, PageHeader, RowList, Section } from '@/components/ui/Misc'
import { Toolbar, FilterChip } from '@/components/ui/Table'
import { PayBandChip } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { ShortlistActions } from './ShortlistActions'
import { formatDate } from '@/lib/dates'
import { noticeLabel } from '@/lib/sample-people'

export const metadata = { title: 'Shortlist' }

export default async function ShortlistPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const sp = await searchParams
  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id, status: { in: ['OPEN', 'DRAFT', 'PAUSED'] } },
    include: ROLE_INCLUDE,
    orderBy: { ref: 'asc' },
  })
  const swipes = await db.swipe.findMany({
    where: {
      side: 'COMPANY',
      action: 'SHORTLIST',
      role: { companyId: ctx.company.id },
      ...(sp.role ? { roleId: sp.role } : {}),
    },
    orderBy: { updatedAt: 'desc' },
  })
  const t = await now()
  const rate = await inrPerAed()
  const users = Object.fromEntries(
    (await db.user.findMany({ where: { id: { in: swipes.map((s) => s.actorUserId) } } })).map((x) => [
      x.id,
      x.fullName,
    ]),
  )
  const rows = (
    await Promise.all(
      swipes.map(async (s) => {
        const c = await db.candidateProfile.findUnique({
          where: { id: s.candidateId },
          include: CANDIDATE_INCLUDE,
        })
        const role = roles.find((r) => r.id === s.roleId)
        if (!c || !role || !['PUBLISHED', 'PAUSED'].includes(c.visibility)) return null
        return { s, role, card: await deckCardFor(c, role, t, rate, false) }
      }),
    )
  ).filter(Boolean) as {
    s: (typeof swipes)[number]
    role: (typeof roles)[number]
    card: Awaited<ReturnType<typeof deckCardFor>>
  }[]
  const groups = roles
    .map((role) => ({ role, rows: rows.filter((r) => r.role.id === role.id) }))
    .filter((g) => g.rows.length)
  return (
    <div>
      <PageHeader
        title="Shortlist"
        actions={
          roles.some((r) => r.status === 'OPEN') && (
            <LinkButton
              href={`/r/deck/${(roles.find((r) => r.id === sp.role) ?? roles.find((r) => r.status === 'OPEN'))!.id}`}
              variant="secondary"
            >
              <Layers aria-hidden /> Open deck
            </LinkButton>
          )
        }
      >
        <span className="tabular">{rows.length}</span> saved {rows.length === 1 ? 'pitch' : 'pitches'}.
        Shortlisting is free; an introduction uses 1 unlock, and you review it before anything is sent.
      </PageHeader>
      {roles.length > 1 && (
        <Toolbar>
          <FilterChip href="/r/shortlist" active={!sp.role}>
            All roles
          </FilterChip>
          {roles.map((r) => (
            <FilterChip key={r.id} href={`/r/shortlist?role=${r.id}`} active={sp.role === r.id}>
              {r.title}
            </FilterChip>
          ))}
        </Toolbar>
      )}
      {!groups.length ? (
        <EmptyState icon={Bookmark}>
          Nothing shortlisted{sp.role ? ' for this role' : ''}. Swipe right in the deck to keep someone here.
        </EmptyState>
      ) : (
        <div className="mt-xl space-y-2xl">
          {groups.map(({ role, rows: list }) => (
            <Section
              key={role.id}
              title={role.title}
              description={
                <>
                  {role.ref} · {payRangeFor(role)} · {role.city}
                  {role.status !== 'OPEN' &&
                    ` · ${role.status === 'DRAFT' ? 'Draft' : 'Paused'}, introductions open once it is live`}
                </>
              }
              actions={
                <LinkButton href={`/r/deck/${role.id}`} variant="ghost" size="sm">
                  Back to deck <ArrowRight aria-hidden />
                </LinkButton>
              }
            >
              <RowList label={`Shortlisted for ${role.title}`}>
                {list.map(({ s, card }) => (
                  <li
                    key={s.id}
                    data-row
                    className="flex flex-col gap-lg p-lg sm:p-xl lg:flex-row lg:items-start"
                  >
                    <div className="flex min-w-0 flex-1 gap-lg">
                      {card.pitch?.posterUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- short-lived signed link
                        <img
                          src={card.pitch.posterUrl}
                          alt=""
                          className="h-[88px] w-[70px] shrink-0 rounded-md bg-surface-container object-cover object-[50%_30%]"
                        />
                      ) : (
                        <Monogram text={card.initial || card.displayName.slice(0, 1)} size={56} />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-md gap-y-xs">
                          <h3 className="font-heading text-title-lg text-primary">{card.displayName}</h3>
                          <span className="tabular text-label-md text-success">{card.fit.total}% fit</span>
                          <PayBandChip band={card.fit.band} />
                        </div>
                        <p className="text-body-sm text-text-secondary">
                          {card.title} · {card.city} · {card.years} years · {noticeLabel(card.noticeDays)}
                        </p>
                        {card.pullQuote && (
                          <p className="mt-sm font-heading text-title-md text-primary">
                            &ldquo;{card.pullQuote}&rdquo;
                          </p>
                        )}
                        {card.fit.why.length > 0 && (
                          <ul className="mt-sm flex flex-wrap gap-x-lg gap-y-xs text-body-sm text-on-surface">
                            {card.fit.why.slice(0, 3).map((w) => (
                              <li key={w} className="flex items-center gap-xs">
                                <Check
                                  size={16}
                                  strokeWidth={2.2}
                                  className="shrink-0 text-success"
                                  aria-hidden
                                />
                                {w}
                              </li>
                            ))}
                          </ul>
                        )}
                        <p className="mt-sm text-label-sm text-text-secondary">
                          Shortlisted by {users[s.actorUserId] ?? 'your team'} · {formatDate(s.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-sm lg:max-w-[300px] lg:justify-end">
                      {role.status === 'OPEN' && (
                        <LinkButton href={`/r/deck/${role.id}?confirm=${card.candidateId}`} size="sm">
                          Request introduction · 1 unlock
                        </LinkButton>
                      )}
                      <LinkButton
                        href={`/r/candidates/${card.candidateId}?role=${role.id}`}
                        variant="secondary"
                        size="sm"
                      >
                        Full profile
                      </LinkButton>
                      <ShortlistActions
                        roleId={role.id}
                        candidateId={card.candidateId}
                        candidateName={card.displayName}
                        canShare={!!ctx.features.shareLinks}
                      />
                    </div>
                  </li>
                ))}
              </RowList>
            </Section>
          ))}
        </div>
      )}
    </div>
  )
}
