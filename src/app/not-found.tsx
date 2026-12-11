import Link from 'next/link'
import { Wordmark } from '@/components/shell/Wordmark'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-[480px] flex-col justify-center gap-xl px-xl">
      <Wordmark />
      <div className="flex flex-col gap-sm rounded-md border border-outline bg-surface-card p-xl">
        <span className="font-mono text-mono-sm text-text-secondary">404 · Not Found</span>
        <h1 className="font-headline text-title-md text-primary">This page does not exist</h1>
        <p className="text-body-sm text-text-secondary">
          This link may have expired or the candidate switched their profile visibility to private.
        </p>
        <Link href="/" className="mt-xs text-label-md text-primary underline">
          Return home
        </Link>
      </div>
    </main>
  )
}
