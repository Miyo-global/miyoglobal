import { cn } from '@/lib/cn'

export function Progress({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <div className="mb-6">
      <p className="text-overline uppercase text-stone-600">
        Step {step} of {total} · {label}
      </p>
      <div className="mt-2 flex gap-1.5" aria-hidden>
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className={cn('h-1 flex-1 rounded-full', i < step ? 'bg-navy-900' : 'bg-stone-200')}
          />
        ))}
      </div>
    </div>
  )
}
