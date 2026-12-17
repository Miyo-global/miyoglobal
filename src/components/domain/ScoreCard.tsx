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
      className={cn('rounded-xl border border-outline bg-surface-card p-5', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-label-md text-on-surface">
          {s.type === 'INTERVIEW' ? 'AI interview' : `Skill exam · ${s.label.replace(' exam', '')}`}
        </p>
        <p className="tabular text-body-sm text-text-secondary">{formatDate(s.takenAt)}</p>
      </div>
      <p className="mt-1 text-body-sm text-text-secondary">
        {s.reviewed ? 'Scored by AI · Reviewed by MIYO' : 'Scored by AI · Not yet reviewed'}
      </p>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-2">
        <span className="tabular text-stat text-primary">{s.score}</span>
        <span className="text-body-md text-text-secondary">/ 100</span>
        <span className="text-title-md text-on-surface">{VERDICT[s.verdict] ?? verdictWord(s.score)}</span>
        {pending && (
          <span className="ml-auto rounded-full bg-warning-container px-[10px] py-[3px] text-label-sm font-semibold text-on-warning-container">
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
              className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-t border-outline py-3"
            >
              <dt className="text-body-sm font-medium text-on-surface">{r.label}</dt>
              <dd className="pt-1.5">
                <span role="img" className="flex items-center gap-1" aria-label={`${r.score} of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={cn('h-2 w-2 rounded-full', n <= r.score ? 'bg-primary' : 'bg-outline')}
                    />
                  ))}
                </span>
              </dd>
              <dd className="col-span-2 text-body-sm text-text-secondary">&ldquo;{r.evidence}&rdquo;</dd>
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
                  ? 'rounded-full bg-warning-container px-[10px] py-[3px] font-semibold text-on-warning-container'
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
