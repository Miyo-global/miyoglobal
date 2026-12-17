import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { accountSession, isPlaceholderEmail } from '@/server/accounts/auth'
import { PROVIDER_LABEL, providerReady } from '@/server/accounts/config'
import { rawDb } from '@/server/db'
import { isFreeMail } from '@/server/services/auth'
import { accountErrorText } from '@/lib/account-errors'
import { formatDateTimeLong } from '@/lib/dates'
import { PublicHeader } from '@/components/shell/PublicShell'
import { AccountClient } from './AccountClient'
import { TwoFactorSetup } from '@/components/account/TwoFactorSetup'
import { livePersonFor } from '@/server/accounts/bridge'
import { enterHref } from '@/components/account/AccountSignIn'

export const metadata = { title: 'Your account' }
export const dynamic = 'force-dynamic'

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; setup?: string }>
}) {
  const s = await accountSession(await headers())
  if (!s) redirect('/login')
  const [me, identities] = await Promise.all([
    rawDb.authUser.findUniqueOrThrow({ where: { id: s.user.id } }),
    rawDb.authIdentity.findMany({
      where: { userId: s.user.id },
      select: { id: true, providerId: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
  ])
  const hasEmail = !isPlaceholderEmail(me.email)
  const person = await livePersonFor(me)
  const staff = person?.role === 'ADMIN'
  const sp = await searchParams
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto w-full max-w-[720px] px-lg pb-4xl pt-2xl sm:px-xl">
        <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
          {me.name ? `Hello, ${me.name}` : 'Your account'}
        </h1>
        <p className="mt-sm text-body-md text-text-secondary">
          Your account is kept apart from the sample data. Nobody sees your profile until you publish it, and
          no company gets your contact details without your yes.{' '}
          {person && !staff && (
            <a href={enterHref()} className="text-primary underline">
              Continue to MIYO
            </a>
          )}
          {!person && (
            <Link href="/login?next=/r/select#sample" className="text-primary underline">
              Explore with sample data
            </Link>
          )}
        </p>
        <AccountClient
          email={hasEmail ? me.email : null}
          verified={me.emailVerified}
          intent={me.intent as 'CANDIDATE' | 'COMPANY' | null}
          suggestCompany={hasEmail && !isFreeMail(me.email)}
          initialError={accountErrorText(sp.error)}
          connections={(['credential', 'google', 'twitter'] as const).map((p) => {
            const hit = identities.find((i) => i.providerId === p)
            return {
              provider: p,
              label: PROVIDER_LABEL[p],
              id: hit?.id ?? null,
              since: hit ? formatDateTimeLong(hit.createdAt) : null,
              available: p === 'credential' ? false : providerReady(p),
            }
          })}
        />
        {(staff || sp.setup === 'two-factor' || me.twoFactorEnabled) && (
          <section
            className="mt-xl rounded-md border border-outline bg-surface-card p-lg sm:p-xl"
            aria-labelledby="second"
          >
            <h2 id="second" className="font-title text-title-lg text-primary">
              Authenticator codes
            </h2>
            {staff && !me.twoFactorEnabled && (
              <p className="mt-sm text-body-md text-on-surface">
                You have a MIYO desk account. Turn this on, then sign out and sign in again with your code to
                open the desk.
              </p>
            )}
            <TwoFactorSetup enabled={!!me.twoFactorEnabled} />
            {staff && me.twoFactorEnabled && (
              <a href={enterHref('/admin')} className="mt-md inline-block text-primary underline">
                Open the MIYO desk
              </a>
            )}
          </section>
        )}
      </main>
    </>
  )
}
