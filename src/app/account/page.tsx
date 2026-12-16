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

export const metadata = { title: 'Your account' }
export const dynamic = 'force-dynamic'

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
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
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto w-full max-w-[720px] px-lg pb-4xl pt-2xl sm:px-xl">
        <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
          {me.name ? `Hello, ${me.name}` : 'Your account'}
        </h1>
        <p className="mt-sm text-body-md text-text-secondary">
          Hiring with real companies and candidates is not open on this beta. Your account is kept apart from
          the sample data, and no employer can see it.{' '}
          <Link href="/login?next=/r/select#sample" className="text-primary underline">
            Explore with sample data
          </Link>
        </p>
        <AccountClient
          email={hasEmail ? me.email : null}
          verified={me.emailVerified}
          intent={me.intent as 'CANDIDATE' | 'COMPANY' | null}
          suggestCompany={hasEmail && !isFreeMail(me.email)}
          initialError={accountErrorText((await searchParams).error)}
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
      </main>
    </>
  )
}
