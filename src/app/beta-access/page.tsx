import { Wordmark } from '@/components/shell/Wordmark'

export const metadata = { title: 'Private beta', robots: { index: false, follow: false } }

export default async function BetaAccess({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; e?: string }>
}) {
  const sp = await searchParams
  const next = sp.next && /^\/(?![/\\])/.test(sp.next) && !/[\\\s]/.test(sp.next) ? sp.next : '/'
  return (
    <main className="mx-auto flex min-h-screen max-w-[520px] flex-col justify-center gap-xl px-lg py-2xl sm:px-xl">
      <Wordmark />
      <div>
        <h1 className="font-headline text-display-lg-mobile text-primary">Meet people ready to interview.</h1>
        <p className="mt-md text-body-lg text-on-surface">
          MIYO Select: give us one role, and within seven days our recruiters introduce 3 to 5 people they
          have screened and who want to meet you.
        </p>
      </div>
      <form
        method="post"
        action="/api/beta-access"
        className="flex flex-col gap-md rounded-md border border-outline bg-surface-card p-xl"
      >
        <h2 className="font-title text-title-lg text-primary">This is a private beta</h2>
        <p className="text-body-sm text-text-secondary">
          Enter the access code the MIYO team gave you. No code? Write to beta@miyoglobal.com.
        </p>
        {sp.e && (
          <p
            id="code-error"
            role="alert"
            className="rounded border border-danger-container bg-danger-container p-sm text-body-sm text-danger"
          >
            {sp.e === 'rate'
              ? 'Too many tries. Wait a minute and try again.'
              : 'That code is not right. Check it and try again.'}
          </p>
        )}
        <input type="hidden" name="next" value={next} />
        <label className="flex flex-col gap-xs text-label-md text-on-surface">
          Access code
          <input
            name="code"
            type="password"
            autoComplete="off"
            required
            aria-invalid={sp.e ? true : undefined}
            aria-describedby={sp.e ? 'code-error' : undefined}
            className="min-h-[44px] rounded border border-field bg-surface-card px-md font-mono text-body-md"
          />
        </label>
        <button
          type="submit"
          className="min-h-[44px] rounded bg-primary px-lg text-label-lg font-semibold text-on-primary hover:bg-secondary-navy"
        >
          Continue
        </button>
      </form>
    </main>
  )
}
