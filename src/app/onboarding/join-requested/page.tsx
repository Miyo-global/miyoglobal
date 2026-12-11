import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { emailDomain } from '@/server/services/auth'
import { LogoutLink } from '@/components/ui/LogoutLink'
import { Wordmark } from '@/components/shell/Wordmark'

export const dynamic = 'force-dynamic'

export default async function JoinRequested() {
  const u = await pageUser('RECRUITER', { allowOnboarding: true })
  const c = await db.company.findUnique({ where: { domain: emailDomain(u.email) } })
  const owner = c
    ? await db.companyMember.findFirst({
        where: { companyId: c.id, memberRole: 'OWNER' },
        include: { user: true },
      })
    : null
  return (
    <main className="mx-auto max-w-candidate px-4 py-10">
      <Wordmark />
      <h1 className="mt-10 font-headline text-headline-lg-mobile text-primary">Request sent</h1>
      <p className="mt-3 text-body-md text-on-surface">
        Request sent to {owner?.user.fullName ?? 'the owner'} at {c?.displayName ?? 'your company'}.
        You&apos;ll get access when {owner ? 'they approve' : 'it is approved'} it.
      </p>
      <LogoutLink className="mt-6 text-body-sm text-primary underline">Sign out</LogoutLink>
    </main>
  )
}
