import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { recruiterContext } from '@/server/services/company'
import { expireDueRecords } from '@/server/services/matching'
import { now } from '@/server/clock'
import { PageHeader } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { STAGE_LABEL, type Stage } from '@/lib/types'
import { MatchList, matchListData } from '@/components/match/MatchList'

export const metadata = { title: 'Matches' }

export default async function RecruiterMatches({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; stage?: string; due?: string }>
}) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  await expireDueRecords()
  const sp = await searchParams
  const data = await matchListData(ctx.company.id, sp)
  const focus = data.rows.find((r) => r.replyBy) ?? data.rows[0]
  return (
    <div>
      <PageHeader title="Matches">
        Consented matches. Reply within 48 hours of a candidate accepting.
      </PageHeader>
      <div className="grid grid-cols-1 items-start gap-xl lg:grid-cols-12">
        <div className="lg:col-span-5">
          <MatchList {...data} serverNow={(await now()).toISOString()} filters={sp} activeId={focus?.id} />
        </div>
        {focus && (
          <section className="hidden flex-col gap-md rounded-md border border-outline bg-surface-card p-xl lg:col-span-7 lg:flex">
            <div className="flex items-start justify-between gap-md">
              <div>
                <h2 className="font-headline text-headline-md text-primary">{focus.name}</h2>
                <p className="text-body-sm text-text-secondary">
                  {focus.role} ·{' '}
                  {focus.status === 'ACTIVE' ? STAGE_LABEL[focus.stage as Stage] : focus.status.toLowerCase()}
                </p>
              </div>
              <LinkButton href={`/r/matches/${focus.id}`}>Open workspace</LinkButton>
            </div>
            {focus.last && (
              <p className="rounded border border-outline bg-surface p-md text-body-sm text-on-surface">
                {focus.last}
              </p>
            )}
            <p className="text-body-sm text-text-secondary">
              Identity and contact details are shown in the workspace once the candidate has consented.
            </p>
          </section>
        )}
      </div>
    </div>
  )
}
