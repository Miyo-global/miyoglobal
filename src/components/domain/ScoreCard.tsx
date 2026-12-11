import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/dates'
import type { ScoreView } from '@/lib/views'

const VERDICT: Record<string, string> = {
  STRONG: 'Strong',
  SOLID: 'Solid',
  MIXED: 'Mixed',
  NEEDS_WORK: 'Needs work',
}

export function verdictWord(score: number) {
  return score >= 85 ? 'Strong' : score >= 70 ? 'Solid' : score >= 50 ? 'Mixed' : 'Needs work'
}

export function ScoreCard({
  s,
  integrity,
  pending,
  footer,
  className,
  compact,
}: {
  s: ScoreView
  integrity?: string | null
  pending?: boolean
  footer?: React.ReactNode
  className?: string
  compact?: boolean
}) {
  return (
    <section
      data-testid="score-card"
      className={cn('rounded-md border border-outline bg-surface-card p-5', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-label-sm tracking-wider uppercase text-text-secondary">
          {s.type === 'INTERVIEW'
            ? 'AI INTERVIEW'
            : `SKILL EXAM · ${s.label.replace(' exam', '').toUpperCase()}`}
        </p>
        <p className="text-body-sm text-text-secondary">{formatDate(s.takenAt)}</p>
      </div>
      <p className="mt-1 text-body-sm text-text-secondary">
        {s.reviewed ? 'Scored by AI · Reviewed by MIYO' : 'Scored by AI · Not yet reviewed'}
      </p>
      <div className="mt-4 flex items-baseline gap-3">
        <span className="font-mono text-mono-lg text-on-surface">{s.score}</span>
        <span className="font-mono text-body-md text-text-secondary">/ 100</span>
        <span className="text-title-md text-on-surface">{VERDICT[s.verdict] ?? verdictWord(s.score)}</span>
        {pending && (
          <span className="ml-auto rounded-sm border border-warning-container bg-warning-container px-2 py-0.5 text-label-md text-warning">
            Pending review
          </span>
        )}
      </div>
      {s.answeredInText && <p className="mt-1 text-body-sm text-text-secondary">Answered in text</p>}
      {!compact && s.rubric && s.rubric.length > 0 && (
        <dl className="mt-4">
          {s.rubric.map((r) => (
            <div
              key={r.key}
              className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-t border-outline py-3 sm:grid-cols-[160px_72px_1fr]"
            >
              <dt className="text-body-sm font-medium text-on-surface">{r.label}</dt>
              <dd className="sm:pt-1.5">
                <span role="img" className="flex items-center gap-1" aria-label={`${r.score} of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={cn('h-2 w-2', n <= r.score ? 'bg-primary' : 'bg-outline')} />
                  ))}
                </span>
              </dd>
              <dd className="col-span-2 text-body-sm text-on-surface sm:col-span-1">
                &ldquo;{r.evidence}&rdquo;
              </dd>
            </div>
          ))}
        </dl>
      )}
      {(integrity || footer) && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-outline pt-3 text-body-sm">
          {integrity && (
            <span
              className={cn(
                integrity.includes('flag sent')
                  ? 'rounded-sm border border-warning-container bg-warning-container px-2 py-0.5 text-warning'
                  : 'text-text-secondary',
              )}
            >
              {integrity}
            </span>
          )}
          {footer}
        </div>
      )}
    </section>
  )
}
