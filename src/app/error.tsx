'use client'

import { Button } from '@/components/ui/Button'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-candidate flex-col justify-center px-4">
      <h1 className="font-serif text-h1-m text-navy-900">This page didn&apos;t load</h1>
      <p className="mt-3 text-body text-stone-700">
        We couldn&apos;t load this page. Your saved work is safe. Try again, or go back a page.
      </p>
      <div className="mt-6">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      </div>
    </main>
  )
}
