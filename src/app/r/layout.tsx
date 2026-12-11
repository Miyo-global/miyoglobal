import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { DemoBanner } from '@/components/ui/DemoBanner'
import { ToastProvider } from '@/components/ui/Toast'
import { SideNav } from '@/components/shell/SideNav'
import { NotificationBell } from '@/components/shell/NotificationBell'

export const dynamic = 'force-dynamic'

export default async function RecruiterLayout({ children }: { children: React.ReactNode }) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const [unread, replyDue] = await Promise.all([
    db.notification.count({ where: { userId: u.id, readAt: null } }),
    db.match.count({ where: { companyId: ctx.company.id, status: 'ACTIVE', companyFirstReplyAt: null } }),
  ])
  const groups = [
    {
      items: [
        { href: '/r/home', label: 'Home', icon: 'home' },
        { href: '/r/roles', label: 'Roles', icon: 'roles' },
        { href: '/r/shortlist', label: 'Shortlist', icon: 'shortlist' },
        { href: '/r/matches', label: 'Matches', icon: 'matches', count: replyDue },
        { href: '/r/pipeline', label: 'Pipeline', icon: 'pipeline' },
        { href: '/r/select', label: 'MIYO Select', icon: 'select' },
      ],
    },
    {
      label: 'Company',
      items: [
        { href: '/r/company', label: 'Company', icon: 'company' },
        { href: '/r/billing', label: 'Billing', icon: 'billing' },
        { href: '/r/team', label: 'Team', icon: 'team' },
        { href: '/r/analytics', label: 'Analytics', icon: 'analytics' },
        { href: '/r/notifications', label: 'Notifications', icon: 'bell', count: unread },
      ],
    },
  ]
  return (
    <ToastProvider>
      <DemoBanner name={u.fullName} role="RECRUITER" org={ctx.company.displayName} />
      <div className="md:flex">
        <SideNav groups={groups} home="/r/home" />
        <div className="min-w-0 flex-1">
          <div className="hidden h-14 items-center justify-end gap-2 border-b border-outline bg-surface px-6 md:flex">
            <span className="text-body-sm text-text-secondary">{ctx.company.displayName}</span>
            <NotificationBell href="/r/notifications" count={unread} />
          </div>
          <main id="main" className="mx-auto w-full max-w-content px-4 pb-16 pt-6 sm:px-6">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
