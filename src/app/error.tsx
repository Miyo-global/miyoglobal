'use client'

import { Button, LinkButton } from '@/components/ui/Button'
import { TriangleAlert } from '@/components/icons'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="grid min-h-[70dvh] place-items-center bg-surface px-lg py-3xl">
      <div className="flex w-full max-w-[30rem] flex-col items-start gap-md rounded-xl border border-outline bg-surface-card p-5 sm:p-2xl">
        <span className="grid size-11 place-items-center rounded-[14px] bg-warning-container text-on-warning-container">
          <TriangleAlert size={22} strokeWidth={1.8} aria-hidden />
        </span>
        <h1 className="font-heading text-h2 text-primary">Something went wrong</h1>
        <p className="text-body-md text-text-secondary">
          We could not load this page. Nothing was saved or charged, and no unlocks were used. Try again, or
          go back to the start.
        </p>
        <div className="mt-sm flex flex-wrap gap-sm">
          <Button type="button" onClick={reset}>
            Try again
          </Button>
          <LinkButton href="/" variant="secondary">
            Go to the home page
          </LinkButton>
        </div>
      </div>
    </main>
  )
}
