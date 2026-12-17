import { Logo } from '@/components/shell/Wordmark'
import { LinkButton } from '@/components/ui/Button'
import { Search } from '@/components/icons'

export default function NotFound() {
  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center gap-xl bg-surface px-lg py-3xl"
    >
      <Logo className="h-10" />
      <div className="flex w-full max-w-[30rem] flex-col items-start gap-md rounded-xl border border-outline bg-surface-card p-5 sm:p-2xl">
        <span className="grid size-11 place-items-center rounded-[14px] border border-outline bg-surface text-text-secondary">
          <Search size={22} strokeWidth={1.8} aria-hidden />
        </span>
        <h1 className="font-heading text-h2 text-primary">We could not find that page</h1>
        <p className="text-body-md text-text-secondary">
          The link may be mistyped or out of date, or the profile it pointed to is no longer shared.
        </p>
        <div className="mt-sm flex flex-wrap gap-sm">
          <LinkButton href="/">Go to the home page</LinkButton>
          <LinkButton href="/login" variant="secondary">
            Sign in
          </LinkButton>
        </div>
      </div>
    </main>
  )
}
