import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { emailDomain } from '@/server/services/auth'
import { LogoutLink } from '@/components/ui/LogoutLink'
import { Wordmark } from '@/components/shell/Wordmark'
import { buttonClass } from '@/components/ui/Button'
import { StatusChip } from '@/components/ui/Chips'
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
  const approver = owner?.user.fullName ?? 'the owner'
  return (
    <div className="min-h-dvh bg-surface">
      <header className="flex h-16 items-center justify-between border-b border-outline bg-surface-card px-lg sm:px-2xl">
        <Wordmark />
        <LogoutLink className={buttonClass('ghost', 'sm')}>Switch account</LogoutLink>
      </header>
      <main id="main" className="mx-auto flex max-w-[34rem] flex-col gap-lg px-lg py-3xl">
        <section className="flex flex-col items-start gap-md rounded-xl border border-outline bg-surface-card p-5 sm:p-2xl">
          <div className="flex w-full items-center justify-between gap-md">
            <span className="grid size-11 place-items-center rounded-[14px] bg-gold-container text-on-gold-container">
              <UserCheck size={22} strokeWidth={1.8} aria-hidden />
            </span>
            <StatusChip tone="warning">Waiting for approval</StatusChip>
          </div>
          <h1 className="font-heading text-h2 text-primary">Membership request sent</h1>
          <p className="text-body-md text-text-secondary">
            Request sent to {approver} at{' '}
            <strong className="text-on-surface">{c?.displayName ?? 'your company'}</strong>
            {c ? <> ({c.domain})</> : null}. You&apos;ll get access when{' '}
            {owner ? 'they approve' : 'it is approved'} it.
          </p>
          <ol className="w-full divide-y divide-outline border-y border-outline text-body-sm">
            <li className="flex gap-md py-md">
              <span className="tabular font-semibold text-primary">1</span>
              <span className="text-on-surface">
                {owner
                  ? `${approver} approves your request from their team page.`
                  : 'Your company approves your request.'}{' '}
                Until then you cannot see roles, candidates or matches.
              </span>
            </li>
            <li className="flex gap-md py-md">
              <span className="tabular font-semibold text-primary">2</span>
              <span className="text-on-surface">
                Once approved, you can open roles, candidate decks and matches for your company.
              </span>
            </li>
          </ol>
          <p className="text-body-sm text-text-secondary">
            Waiting a while? Ask {approver} directly. Signed in as {u.email}.
          </p>
          <LogoutLink className={buttonClass('primary', 'md', 'w-full')}>Sign out</LogoutLink>
        </section>
      </main>
    </div>
  )
}
