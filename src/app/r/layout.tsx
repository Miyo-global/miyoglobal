import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import Link from 'next/link'
import { unlockBalance } from '@/server/services/ledger'
import { TopBar } from '@/components/shell/TopBar'
import { ToastProvider } from '@/components/ui/Toast'
import { SideNav } from '@/components/shell/SideNav'

export const dynamic = 'force-dynamic'

export default async function RecruiterLayout({ children }: { children: React.ReactNode }) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const [unread, replyDue] = await Promise.all([
    db.notification.count({ where: { userId: u.id, readAt: null } }),
    db.match.count({ where: { companyId: ctx.company.id, status: 'ACTIVE', companyFirstReplyAt: null } }),
  ])
  const [unlocks, firstRole] = await Promise.all([
    unlockBalance(ctx.company.id),
    db.role.findFirst({ where: { companyId: ctx.company.id, status: 'OPEN' }, orderBy: { ref: 'asc' } }),
  ])
  const groups = [
    {
      items: [
        { href: '/r/home', label: 'Home', icon: 'dashboard' },
        { href: '/r/select', label: 'MIYO Select', icon: 'select' },
      ],
    },
    {
      label: 'Find people yourself',
      items: [
        { href: '/r/roles', label: 'Roles', icon: 'roles' },
        {
          href: firstRole ? `/r/deck/${firstRole.id}` : '/r/roles',
          label: 'Candidate decks',
          icon: 'deck',
          match: '/r/deck',
        },
        { href: '/r/shortlist', label: 'Shortlist', icon: 'shortlist' },
        { href: '/r/matches', label: 'Matches', icon: 'matches', count: replyDue },
        { href: '/r/pipeline', label: 'Pipeline', icon: 'columns' },
      ],
    },
    {
      label: 'Your company',
      items: [
        { href: '/r/company', label: 'Company', icon: 'company' },
        { href: '/r/team', label: 'Team', icon: 'team' },
        { href: '/r/billing', label: 'Billing', icon: 'billing' },
        { href: '/r/analytics', label: 'Analytics', icon: 'analytics' },
        { href: '/r/notifications', label: 'Notifications', icon: 'bell', count: unread },
      ],
    },
  ]
  const c = ctx.company
  const status =
    c.verificationStatus === 'VERIFIED'
      ? c.reliabilityScore === null
        ? 'Verified'
        : `Verified · replies on time ${c.reliabilityScore}%`
      : c.verificationStatus === 'REVOKED' || c.verificationStatus === 'SUSPENDED'
        ? 'Suspended by MIYO'
        : 'Verification pending'
  return (
    <ToastProvider>
      <div className="md:flex">
        <SideNav
          groups={groups}
          home="/r/home"
          subtitle={c.displayName}
          footer={{
            name: u.fullName,
            detail: `${ctx.plan?.name ?? 'No'} plan · ${unlocks.total} unlocks`,
          }}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            right={
              <Link href="/r/notifications" className="text-primary underline">
                Notifications ({unread})
              </Link>
            }
          >
            Sample data · {c.displayName} ({status}) · {u.fullName}
          </TopBar>
          <main id="main" className="flex w-full max-w-[1160px] flex-1 flex-col p-lg sm:p-2xl">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
