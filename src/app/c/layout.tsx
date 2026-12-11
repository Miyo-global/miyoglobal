import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { DemoBanner } from '@/components/ui/DemoBanner'
import { ToastProvider } from '@/components/ui/Toast'
import { CandidateHeader, CandidateTabBar } from '@/components/shell/CandidateChrome'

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
      <DemoBanner
        name={u.fullName}
        role="CANDIDATE"
        right={<span className="font-mono text-brand-gold">Free forever</span>}
      />
      <div className="mx-auto flex min-h-[calc(100vh-24px)] w-full max-w-candidate flex-col pb-[76px]">
        <CandidateHeader unread={unread} />
        <main id="main" className="flex flex-1 flex-col gap-lg px-lg py-xl">
          {children}
        </main>
      </div>
      <CandidateTabBar items={items} />
    </ToastProvider>
  )
}
