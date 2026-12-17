import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { ToastProvider } from '@/components/ui/Toast'
import { CandidateHeader, CandidateMain, CandidateTabBar } from '@/components/shell/CandidateChrome'
import { AppShell, WorkspacePill } from '@/components/shell/SideNav'
import { NotificationBell } from '@/components/shell/NotificationBell'
import { UserRound } from '@/components/icons'

export const dynamic = 'force-dynamic'

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const u = await pageUser('CANDIDATE')
  const [unread, requests, asks] = await Promise.all([
    db.notification.count({ where: { userId: u.id, readAt: null } }),
    db.match.count({ where: { candidate: { userId: u.id }, status: 'REQUESTED' } }),
    db.selectPermission.count({
      where: {
        candidate: { userId: u.id },
        status: 'PENDING',
        expiresAt: { gt: await now() },
        request: { status: { notIn: ['CLOSED', 'CANCELLED'] } },
      },
    }),
  ])
  const items = [
    { href: '/c/home', label: 'Home', icon: 'home' },
    { href: '/c/pitch', label: 'Pitch', icon: 'pitch' },
    { href: '/c/matches', label: 'Matches', icon: 'matches', count: requests },
    { href: '/c/profile', label: 'Profile', icon: 'profile', match: '/c/profile' },
  ]
  const groups = [
    { items },
    {
      label: 'Opportunities',
      items: [
        { href: '/c/select', label: 'Introduction requests', icon: 'select', count: asks },
        { href: '/c/roles', label: 'Roles for you', icon: 'roles' },
        { href: '/c/assessments', label: 'Skill assessments', icon: 'assess' },
      ],
    },
    {
      label: 'Account',
      items: [{ href: '/c/settings', label: 'Settings and privacy', icon: 'settings' }],
    },
  ]
  const live = u.workspace === 'LIVE'
  return (
    <ToastProvider>
      <AppShell
        groups={groups}
        home="/c/home"
        label="Candidate"
        account={{ name: u.fullName, detail: 'Free for candidates' }}
        sample={!live}
        context={
          <>
            <UserRound size={18} strokeWidth={1.8} aria-hidden className="shrink-0" />
            <span className="truncate">
              <span className="font-semibold text-primary">{u.fullName}</span> · Candidate
            </span>
          </>
        }
        status={<WorkspacePill live={live} />}
        actions={<NotificationBell href="/c/notifications" count={unread} />}
        mobileBar={<CandidateHeader unread={unread} live={live} />}
        footer={<CandidateTabBar items={items} />}
      >
        <CandidateMain>{children}</CandidateMain>
      </AppShell>
    </ToastProvider>
  )
}
