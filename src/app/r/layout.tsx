import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { unlockBalance } from '@/server/services/ledger'
import { ToastProvider } from '@/components/ui/Toast'
import { AppShell, WorkspacePill } from '@/components/shell/SideNav'
import { NotificationBell } from '@/components/shell/NotificationBell'
import { Building2 } from '@/components/icons'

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
        { href: '/r/home', label: 'Overview', icon: 'home' },
        { href: '/r/select', label: 'MIYO Select', icon: 'select' },
      ],
    },
    {
      label: 'Review candidates yourself',
      items: [
        { href: '/r/roles', label: 'Roles', icon: 'roles' },
        {
          href: firstRole ? `/r/deck/${firstRole.id}` : '/r/roles',
          label: 'Candidate deck',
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
  const live = u.workspace === 'LIVE'
  return (
    <ToastProvider>
      <AppShell
        groups={groups}
        home="/r/home"
        label={c.displayName}
        account={{ name: u.fullName, detail: `${ctx.plan?.name ?? 'No'} plan · ${unlocks.total} unlocks` }}
        sample={!live}
        context={
          <>
            <Building2 size={18} strokeWidth={1.8} aria-hidden className="shrink-0" />
            <span className="truncate">
              <span className="font-semibold text-primary">{c.displayName}</span> · {status}
            </span>
          </>
        }
        status={<WorkspacePill live={live} />}
        actions={<NotificationBell href="/r/notifications" count={unread} />}
      >
        {children}
      </AppShell>
    </ToastProvider>
  )
}
