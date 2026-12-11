import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { emailDomain } from '@/server/services/auth'
import { LogoutLink } from '@/components/ui/LogoutLink'
import { Wordmark } from '@/components/shell/Wordmark'
import { UserCheck } from '@/components/icons'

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
    <div className="min-h-screen bg-surface">
      <header className="flex h-[60px] items-center justify-between border-b border-outline bg-surface-card px-lg">
        <Wordmark />
        <LogoutLink className="text-label-md text-primary">Switch account</LogoutLink>
      </header>
      <main className="mx-auto flex max-w-[440px] flex-col px-lg py-4xl">
        <section className="flex flex-col items-center gap-md rounded-md border border-outline bg-surface-card p-xl text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-gold-container text-on-gold-container">
            <UserCheck size={24} strokeWidth={1.75} aria-hidden />
          </span>
          <h1 className="font-headline text-headline-md text-primary">Membership request sent</h1>
          <p className="text-body-md text-text-secondary">
            Request sent to {owner?.user.fullName ?? 'the owner'} at{' '}
            <strong className="text-on-surface">{c?.displayName ?? 'your company'}</strong>
            {c ? (
              <>
                {' '}
                (<span className="font-mono text-mono-sm">{c.domain}</span>)
              </>
            ) : null}
            . You&apos;ll get access when {owner ? 'they approve' : 'it is approved'} it.
          </p>
          <p className="rounded border border-outline bg-surface p-md text-body-sm text-text-secondary">
            Once approved, you can open roles, candidate decks and matches for your company.
          </p>
          <LogoutLink className="inline-flex min-h-[40px] w-full items-center justify-center rounded bg-primary px-lg text-label-lg font-semibold text-on-primary hover:bg-secondary-navy">
            Sign out
          </LogoutLink>
        </section>
      </main>
    </div>
  )
}
