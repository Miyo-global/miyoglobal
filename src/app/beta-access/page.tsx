import { Wordmark } from '@/components/shell/Wordmark'

export const metadata = { title: 'Private beta', robots: { index: false, follow: false } }

export default async function BetaAccess({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; e?: string }>
}) {
  const sp = await searchParams
  const next = sp.next && sp.next.startsWith('/') && !sp.next.startsWith('//') ? sp.next : '/'
  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center gap-xl px-xl">
      <Wordmark />
      <form
        method="post"
        action="/api/beta-access"
        className="flex flex-col gap-md rounded-md border border-outline bg-surface-card p-xl"
      >
        <h1 className="font-headline text-headline-md text-primary">Private beta</h1>
        <p className="text-body-sm text-text-secondary">
          MIYO Global is in private testing. Enter the access code the MIYO team gave you.
        </p>
        {sp.e && (
          <p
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
            className="min-h-[44px] rounded border border-outline-strong bg-surface-card px-md font-mono text-body-md"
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
