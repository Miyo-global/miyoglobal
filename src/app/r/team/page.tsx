import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { planFor } from '@/server/services/ledger'
import { PageHeader } from '@/components/ui/Misc'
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
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader
        title={`Team (${members.filter((m) => m.hasSeat).length} of ${plan.seats === -1 ? 'unlimited' : plan.seats} seats used)`}
        kicker={ctx.company.displayName}
      >
        <span className="font-mono">{members.filter((m) => m.hasSeat).length}</span> of{' '}
        <span className="font-mono">{plan.seats === -1 ? 'unlimited' : plan.seats}</span> seats in use on{' '}
        {plan.name}. A seat lets someone request matches and move candidates.
      </PageHeader>
      <TeamClient
        canEdit={ctx.canAdminBilling}
        domain={ctx.company.domain}
        me={u.id}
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
