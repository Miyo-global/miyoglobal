'use client'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-[480px] flex-col justify-center px-xl">
      <div className="flex flex-col gap-sm rounded-md border border-outline bg-surface-card p-xl">
        <span className="font-mono text-mono-sm text-danger">500 · Server Error</span>
        <h1 className="font-headline text-title-md text-primary">Something went wrong</h1>
        <p className="text-body-sm text-text-secondary">
          We could not load this workspace. No unlocks or payments were charged.
        </p>
        <button
          type="button"
          onClick={reset}
          className="min-h-[40px] self-start rounded bg-primary px-md py-xs text-label-md text-on-primary"
        >
          Retry request
        </button>
      </div>
    </main>
  )
}
