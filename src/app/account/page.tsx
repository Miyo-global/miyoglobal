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
import { AccountClient, Step } from './AccountClient'
import { PageHeader } from '@/components/ui/Misc'
import { buttonClass } from '@/components/ui/Button'
import { TwoFactorSetup } from '@/components/account/TwoFactorSetup'
import { livePersonFor } from '@/server/accounts/bridge'
import { enterHref } from '@/lib/account-errors'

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
  const twoFactor = staff || sp.setup === 'two-factor' || me.twoFactorEnabled
  return (
    <>
      <PublicHeader />
      <main id="main" className="bg-surface">
        <div className="mx-auto w-full max-w-work px-lg pb-4xl pt-2xl sm:px-2xl lg:pt-3xl">
          <PageHeader kicker="Your account" title={me.name ? `Hello, ${me.name}` : 'Your account'}>
            Your account is kept apart from the sample data. Nobody sees your profile until you publish it,
            and no company gets your contact details without your yes.
          </PageHeader>
          <div className="grid items-start gap-xl lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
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
            >
              {twoFactor && (
                <Step
                  n={4}
                  id="second"
                  title="Authenticator codes"
                  state={me.twoFactorEnabled ? 'done' : staff ? 'next' : 'optional'}
                >
                  {staff && !me.twoFactorEnabled && (
                    <p className="mt-sm text-body-md text-on-surface">
                      You have a MIYO desk account. Turn this on, then sign out and sign in again with your
                      code to open the desk.
                    </p>
                  )}
                  <TwoFactorSetup enabled={!!me.twoFactorEnabled} />
                  {staff && me.twoFactorEnabled && (
                    <a href={enterHref('/admin')} className={buttonClass('primary', 'md', 'mt-md')}>
                      Open the MIYO desk
                    </a>
                  )}
                </Step>
              )}
            </AccountClient>
            <aside className="on-navy rounded-xl bg-primary p-[26px] text-on-primary lg:sticky lg:top-[108px]">
              {staff ? (
                <>
                  <h2 className="font-heading text-h3 text-on-primary">MIYO desk access</h2>
                  <p className="mt-sm text-body-md text-navy-100">
                    The desk opens only in a session that signed in with an authenticator code.
                  </p>
                </>
              ) : person ? (
                <>
                  <h2 className="font-heading text-h3 text-on-primary">Pick up where you left off</h2>
                  <p className="mt-sm text-body-md text-navy-100">
                    Your MIYO workspace is ready. Your account settings stay here.
                  </p>
                  <a href={enterHref()} className={buttonClass('accent', 'md', 'mt-lg')}>
                    Continue to MIYO
                  </a>
                </>
              ) : (
                <>
                  <h2 className="font-heading text-h3 text-on-primary">While you set up</h2>
                  <p className="mt-sm text-body-md text-navy-100">
                    Look around with fictional sample people. Nothing there touches your account.
                  </p>
                  <Link href="/login?next=/r/select#sample" className={buttonClass('accent', 'md', 'mt-lg')}>
                    Explore with sample data
                  </Link>
                </>
              )}
            </aside>
          </div>
        </div>
      </main>
    </>
  )
}
