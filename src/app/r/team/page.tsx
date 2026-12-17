import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { planFor } from '@/server/services/ledger'
import { Card, PageHeader, Stats } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { TeamClient } from './TeamClient'

export const metadata = { title: 'Team' }

export default async function Team() {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const plan = await planFor(ctx.company.id)
  const members = await db.companyMember.findMany({
    where: { companyId: ctx.company.id },
    include: { user: true },
    orderBy: { createdAt: 'asc' },
  })
  const seated = members.filter((m) => m.hasSeat).length
  const seats = plan.seats === -1 ? 'unlimited' : plan.seats
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Team" kicker={ctx.company.displayName}>
        <span>{seated}</span> of <span>{seats}</span> seats in use on {plan.name}. A seat lets someone request
        matches and move candidates.
      </PageHeader>
      <TeamClient
        canEdit={ctx.canAdminBilling}
        domain={ctx.company.domain}
        me={u.id}
        summary={
          <Card>
            <Stats
              items={[
                { label: 'Seats in use', value: `${seated} / ${seats}` },
                { label: 'Waiting to join', value: members.filter((m) => m.status === 'REQUESTED').length },
              ]}
            />
            {plan.seats !== -1 && seated >= plan.seats && ctx.canAdminBilling && (
              <LinkButton href="/r/billing?change=1" variant="secondary" size="sm" className="mt-lg">
                Add seats with a bigger plan
              </LinkButton>
            )}
          </Card>
        }
        members={members.map((m) => ({
          id: m.id,
          userId: m.userId,
          name: m.user.fullName,
          email: m.user.email,
          title: m.title,
          role: m.memberRole,
          seat: m.hasSeat,
          status: m.status,
        }))}
      />
    </div>
  )
}
