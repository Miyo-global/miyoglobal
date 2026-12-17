import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { currentUser } from '@/server/auth/session'
import { homeFor } from '@/server/auth/token'
import { demoLoginEnabled, safeNext } from '@/server/services/auth'
import { accountSession } from '@/server/accounts/auth'
import { accountsEnabled, providerReady } from '@/server/accounts/config'
import { PERSONAS } from '@/server/seed/personas'
import { accountErrorText } from '@/lib/account-errors'
import { PublicHeader } from '@/components/shell/PublicShell'
import { AccountSignIn } from '@/components/account/AccountSignIn'
import { Banner } from '@/components/ui/Misc'
import { SamplePicker } from './LoginClient'

export const metadata = { title: 'Sign in' }
export const dynamic = 'force-dynamic'

const INTENT: Record<string, string> = {
  '/r/select': 'to write a hiring brief',
  '/c/pitch': 'to record a pitch',
}

function notice(reason?: string) {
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

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string; error?: string }>
}) {
  const sp = await searchParams
  const u = await currentUser()
  if (u)
    redirect(
      (u.onboardingStep === 'DONE' && safeNext(sp.next, u.role)) ||
        homeFor(
          u.role,
          u.onboardingStep === 'DONE' || (u.role === 'CANDIDATE' && u.onboardingStep === 'PROFILE'),
        ),
    )
  // Signed in with a verified account but no app session yet (or it lapsed): pick the hiring app back up.
  if (!sp.error && (await accountSession(await headers())))
    redirect(`/api/account/enter${sp.next ? `?next=${encodeURIComponent(sp.next)}` : ''}`)
  const demo = demoLoginEnabled()
  const open = accountsEnabled()
  const next = typeof sp.next === 'string' ? sp.next : null
  const why = next ? INTENT[next.split('?')[0]] : null
  const account = (
    <AccountSignIn
      open={open}
      providers={{ google: open && providerReady('google'), twitter: open && providerReady('twitter') }}
      initialError={accountErrorText(sp.error)}
      next={next}
    />
  )
  const sample = demo && <SamplePicker personas={PERSONAS} next={next} />
  return (
    <>
      <PublicHeader />
      <main id="main" className="bg-surface">
        <div className="mx-auto grid w-full max-w-content items-start gap-xl px-lg pb-4xl pt-2xl sm:px-2xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-2xl lg:pt-3xl">
          <div className="flex min-w-0 flex-col gap-xl">
            {notice(sp.reason)}
            <div>
              <h1 className="font-heading text-h1 text-primary">Sign in{why ? ` ${why}` : ''}</h1>
              <p className="mt-sm max-w-[34rem] text-body-md text-text-secondary">
                {open
                  ? 'Use your own account to hire or be found. The sample accounts beside it are fictional, and the two never mix.'
                  : 'This private beta runs on fictional sample people. Pick one to look around; nothing you do is real or charged.'}
              </p>
            </div>
            {open ? account : sample}
          </div>
          <div className="min-w-0">{open ? sample : account}</div>
        </div>
      </main>
    </>
  )
}
