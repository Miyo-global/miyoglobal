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

/** DESIGN_SYSTEM §7.8. Candidate's own view never uses red for low scores. */
export function ScoreCard({
  s,
  integrity,
  pending,
  footer,
  className,
}: {
  s: ScoreView
  integrity?: string | null
  pending?: boolean
  footer?: React.ReactNode
  className?: string
}) {
  return (
    <section
      data-testid="score-card"
      className={cn('rounded-lg border border-stone-200 bg-white p-5', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-overline uppercase text-stone-600">
          {s.type === 'INTERVIEW'
            ? 'AI INTERVIEW'
            : `SKILL EXAM · ${s.label.replace(' exam', '').toUpperCase()}`}
        </p>
        <p className="text-body-sm text-stone-600">{formatDate(s.takenAt)}</p>
      </div>
      <p className="mt-1 text-body-sm text-stone-600">
        {s.reviewed ? 'Scored by AI · Reviewed by MIYO' : 'Scored by AI · Not yet reviewed'}
      </p>
      <div className="mt-4 flex items-baseline gap-3">
        <span className="font-mono text-mono-lg text-ink">{s.score}</span>
        <span className="font-mono text-body text-stone-600">/ 100</span>
        <span className="text-h3 text-stone-800">{VERDICT[s.verdict] ?? verdictWord(s.score)}</span>
        {pending && (
          <span className="ml-auto rounded-sm border border-warning-border bg-warning-bg px-2 py-0.5 text-label text-warning">
            Pending review
          </span>
        )}
      </div>
      {s.answeredInText && <p className="mt-1 text-body-sm text-stone-600">Answered in text</p>}
      {s.rubric && s.rubric.length > 0 && (
        <table className="mt-4 w-full text-left text-body-sm">
          <thead className="sr-only">
            <tr>
              <th>Criterion</th>
              <th>Score out of 5</th>
              <th>Evidence</th>
            </tr>
          </thead>
          <tbody>
            {s.rubric.map((r) => (
              <tr key={r.key} className="border-t border-stone-200 align-top">
                <td className="w-40 py-3 pr-3 font-medium text-stone-800">{r.label}</td>
                <td className="w-24 py-3 pr-3">
                  <span className="flex gap-1" aria-label={`${r.score} of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={cn('h-2 w-2', n <= r.score ? 'bg-navy-900' : 'bg-stone-200')}
                      />
                    ))}
                  </span>
                </td>
                <td className="py-3 text-stone-700">&ldquo;{r.evidence}&rdquo;</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(integrity || footer) && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-stone-200 pt-3 text-body-sm">
          {integrity && (
            <span
              className={cn(
                integrity.includes('flag sent')
                  ? 'rounded-sm border border-warning-border bg-warning-bg px-2 py-0.5 text-warning'
                  : 'text-stone-600',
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
