import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { recruiterContext } from '@/server/services/company'
import { expireDueRecords } from '@/server/services/matching'
import { now } from '@/server/clock'
import { PageHeader } from '@/components/ui/Misc'
import { Tabs } from '@/components/ui/Table'
import { MatchList, matchListData } from '@/components/match/MatchList'
import { db } from '@/server/db'
import { zoneFor } from '@/lib/dates'
import { SentRequests } from './SentRequests'

export const metadata = { title: 'Matches' }

export default async function RecruiterMatches({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; stage?: string; due?: string; view?: string }>
}) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  await expireDueRecords()
  const sp = await searchParams
  const data = await matchListData(ctx.company.id, sp)
  const t = await now()
  const pendingCount = await db.match.count({ where: { companyId: ctx.company.id, status: 'REQUESTED' } })
  const requests = sp.view === 'requests'
  const serverNow = t.toISOString()
  return (
    <div className="mx-auto w-full max-w-[920px]">
      <PageHeader title="Matches">
        Candidates who said yes, and the requests still waiting on them. Reply within 48 hours of an
        acceptance.
      </PageHeader>
      <Tabs
        items={[
          { href: '/r/matches', label: 'Conversations', active: !requests, count: data.rows.length },
          {
            href: '/r/matches?view=requests',
            label: 'Sent requests',
            active: requests,
            count: pendingCount || undefined,
          },
        ]}
      />
      {requests ? (
        <SentRequests companyId={ctx.company.id} now={t} zone={zoneFor(ctx.company.country)} />
      ) : (
        <MatchList {...data} serverNow={serverNow} filters={sp} />
      )}
    </div>
  )
}
