import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { recruiterContext } from '@/server/services/company'
import { expireDueRecords } from '@/server/services/matching'
import { now } from '@/server/clock'
import { PageHeader } from '@/components/ui/Misc'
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
  return (
    <div>
      <PageHeader title="Matches" />
      <MatchList {...data} serverNow={(await now()).toISOString()} filters={sp} />
    </div>
  )
}
