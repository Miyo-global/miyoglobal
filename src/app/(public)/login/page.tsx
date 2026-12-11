import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { currentUser } from '@/server/auth/session'
import { homeFor } from '@/server/auth/token'
import { demoLoginEnabled } from '@/server/services/auth'
import { ADMINS, CANDIDATES, RECRUITERS } from '@/server/seed/people'
import { Wordmark } from '@/components/shell/Wordmark'
import { Banner } from '@/components/ui/Misc'
import { LoginClient, type QuickCard } from './LoginClient'

export const metadata = { title: 'Sign in' }

function signedOutNotice(reason?: string) {
  if (reason === 'expired')
    return (
      <Banner tone="info" title="Your session ended">
        You were signed out after a period away. Sign in again to pick up where you left off.
      </Banner>
    )
  if (reason === 'suspended')
    return (
      <Banner tone="danger" title="This account is suspended">
        An administrator suspended this account, so it can&apos;t sign in. If you think this is a mistake,
        write to beta@miyoglobal.com.
      </Banner>
    )
  return null
}
export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>
}) {
  const sp = await searchParams
  const u = await currentUser()
  if (u)
    redirect(
      homeFor(
        u.role,
        u.onboardingStep === 'DONE' || (u.role === 'CANDIDATE' && u.onboardingStep === 'PROFILE'),
      ),
    )
  const notice = signedOutNotice(sp.reason)
  if (!demoLoginEnabled()) {
    return (
      <main className="mx-auto max-w-candidate px-4 py-16">
        <Wordmark />
        <h1 className="mt-10 font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
          Sign in to the MIYO beta
        </h1>
        {notice && <div className="mt-6">{notice}</div>}
        <p className="mt-3 text-body-md text-on-surface">Sign-in is closed on this build.</p>
      </main>
    )
  }
  const users = await db.user.findMany({
    where: { seedKey: { not: null } },
    select: { id: true, seedKey: true },
  })
  const id = (k: string) => users.find((x) => x.seedKey === k)?.id
  const cards: QuickCard[] = []
  for (const c of CANDIDATES.filter((x) => x.quickLogin)) {
    const uid = id(c.seedKey)
    if (uid)
      cards.push({
        group: 'Candidates',
        userId: uid,
        seedKey: c.seedKey,
        name: `${c.first} ${c.last}`,
        context: `${c.title}, ${c.city}`,
        tag: c.quickLogin!,
      })
  }
  const sameer = id('cand-sameer')
  if (sameer)
    cards.push({
      group: 'Candidates',
      userId: sameer,
      seedKey: 'cand-sameer',
      name: 'Sameer Patel',
      context: 'Ahmedabad',
      tag: 'New account, onboarding not done',
    })
  const companyName: Record<string, string> = {
    NS: 'Northbridge Systems',
    KF: 'Kesari Fintech',
    AN: 'Al Noor Logistics',
    HH: 'Halvorsen Health Technologies India',
  }
  for (const r of RECRUITERS.filter((x) => x.quick)) {
    const uid = id(r.seedKey)
    if (uid)
      cards.push({
        group: 'Companies',
        userId: uid,
        seedKey: r.seedKey,
        name: r.name,
        context: `${r.title}, ${r.company ? companyName[r.company] : 'Dunecrest Technologies'}`,
        tag: r.quick!,
      })
  }
  for (const a of ADMINS) {
    const uid = id(a.seedKey)
    if (uid)
      cards.push({
        group: 'MIYO desk',
        userId: uid,
        seedKey: a.seedKey,
        name: a.name,
        context: a.tag,
        tag: 'Admin',
      })
  }
  return <LoginClient cards={cards} next={sp.next ?? null} notice={notice} />
}
