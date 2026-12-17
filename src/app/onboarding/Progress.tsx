import { Check } from '@/components/icons'
import { cn } from '@/lib/cn'

/** Where someone is in setup: a sentence for everyone, plus a named stepper that marks the current stage. */
export function Progress({ step, labels }: { step: number; labels: string[] }) {
  return (
    <nav aria-label="Setup progress" className="mb-xl">
      <p className="text-label-sm text-text-secondary">
        Step {step} of {labels.length} · {labels[step - 1]}
      </p>
      <ol className="mt-md flex gap-sm">
        {labels.map((l, i) => {
          const state = i + 1 < step ? 'done' : i + 1 === step ? 'current' : 'todo'
          return (
            <li key={l} aria-current={state === 'current' ? 'step' : undefined} className="min-w-0 flex-1">
              <span
                aria-hidden
                className={cn('block h-1.5 rounded-full', state === 'todo' ? 'bg-outline' : 'bg-primary')}
              />
              <span
                className={cn(
                  'mt-sm hidden items-center gap-xs text-label-sm sm:flex',
                  state === 'todo' ? 'text-text-secondary' : 'text-primary',
                )}
              >
                {state === 'done' && <Check size={14} strokeWidth={2.4} aria-hidden />}
                {l}
                {state === 'done' && <span className="sr-only">, done</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
