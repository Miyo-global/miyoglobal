import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { DemoBanner } from '@/components/ui/DemoBanner'
import { ToastProvider } from '@/components/ui/Toast'
import { CandidateHeader, CandidateMain, CandidateTabBar } from '@/components/shell/CandidateChrome'
import { DesktopSideNav } from '@/components/shell/SideNav'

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
      label: 'Grow',
      items: [
        { href: '/c/roles', label: 'Roles for you', icon: 'roles' },
        { href: '/c/select', label: 'Introductions', icon: 'select', count: asks },
        { href: '/c/assessments', label: 'Skill assessments', icon: 'assess' },
      ],
    },
    {
      label: 'Account',
      items: [
        { href: '/c/notifications', label: 'Notifications', icon: 'bell', count: unread },
        { href: '/c/settings', label: 'Settings & privacy', icon: 'settings' },
      ],
    },
  ]
  return (
    <ToastProvider>
      <DemoBanner
        name={u.fullName}
        role="CANDIDATE"
        right={<span className="font-mono text-brand-gold">Free forever</span>}
      />
      <div className="lg:flex">
        <DesktopSideNav
          groups={groups}
          home="/c/home"
          subtitle="Candidate"
          footer={{ name: u.fullName, detail: 'Free forever' }}
        />
        <div className="mx-auto flex min-h-[calc(100vh-24px)] w-full min-w-0 max-w-candidate flex-col pb-[76px] lg:max-w-none lg:flex-1 lg:pb-0">
          <CandidateHeader unread={unread} />
          <CandidateMain>{children}</CandidateMain>
        </div>
      </div>
      <CandidateTabBar items={items} />
    </ToastProvider>
  )
}
