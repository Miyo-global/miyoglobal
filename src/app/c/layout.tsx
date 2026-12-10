import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { DemoBanner } from '@/components/ui/DemoBanner'
import { ToastProvider } from '@/components/ui/Toast'
import { TabBar, TopTabs } from '@/components/shell/TabBar'
import { Wordmark } from '@/components/shell/Wordmark'
import { NotificationBell } from '@/components/shell/NotificationBell'

export const dynamic = 'force-dynamic'

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const u = await pageUser('CANDIDATE')
  const [unread, requests] = await Promise.all([
    db.notification.count({ where: { userId: u.id, readAt: null } }),
    db.match.count({ where: { candidate: { userId: u.id }, status: 'REQUESTED' } }),
  ])
  const items = [
    { href: '/c/home', label: 'Home', icon: 'home' },
    { href: '/c/pitch', label: 'Pitch', icon: 'pitch' },
    { href: '/c/matches', label: 'Matches', icon: 'matches', count: requests },
    { href: '/c/profile', label: 'Profile', icon: 'profile', match: '/c/profile' },
  ]
  return (
    <ToastProvider>
      <DemoBanner name={u.fullName} role="CANDIDATE" />
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-paper/95">
        <div className="mx-auto flex h-14 max-w-content items-center justify-between gap-4 px-4 sm:px-6">
          <Wordmark href="/c/home" />
          <TopTabs items={items} />
          <NotificationBell href="/c/notifications" count={unread} />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-candidate px-4 pb-28 pt-6 sm:pb-16">
        {children}
      </main>
      <TabBar items={items} />
    </ToastProvider>
  )
}
