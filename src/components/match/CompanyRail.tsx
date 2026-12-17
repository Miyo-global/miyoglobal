'use client'

import { useState } from 'react'
import { Lock } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Field, Select, Textarea } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/dates'

export function NotesCard({
  matchId,
  notes,
}: {
  matchId: string
  notes: { id: string; body: string; author: string; at: string }[]
}) {
  const [list, setList] = useState(notes)
  const [body, setBody] = useState('')
  const toast = useToast()
  return (
    <div className="flex flex-col gap-xs">
      <h2 id="private-notes" className="flex items-center gap-sm font-heading text-title-md text-primary">
        <Lock size={16} strokeWidth={2} aria-hidden /> Recruiter-only notes
      </h2>
      <p className="text-label-sm text-on-warning-container">
        Only your company sees these. They are never sent to the candidate.
      </p>
      {list.length > 0 && (
        <ul className="mt-sm divide-y divide-warning-border/40 text-body-sm">
          {list.map((n) => (
            <li key={n.id} className="py-sm first:pt-0">
              <p className="whitespace-pre-wrap text-on-surface">{n.body}</p>
              <p className="mt-xs text-label-sm text-text-secondary">
                {n.author} · {formatDateTime(n.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <Field label="Add a private note" counter={{ value: body.length, max: 1000 }} className="mt-sm">
        {(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} rows={2} />}
      </Field>
      <Button
        size="sm"
        variant="secondary"
        className="mt-xs self-start"
        disabled={!body.trim()}
        onClick={async () => {
          const r = await api<{ id: string }>(`/api/matches/${matchId}/notes`, { json: { body } })
          if (r.error) return toast.show(r.error.message, { tone: 'error' })
          setList([...list, { id: r.data!.id, body, author: 'You', at: new Date().toISOString() }])
          setBody('')
        }}
      >
        Save note
      </Button>
    </div>
  )
}

export function OutcomeCard({ interviewId, name }: { interviewId: string; name: string }) {
  const [rating, setRating] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const toast = useToast()
  const go = async (outcome: 'DONE' | 'NO_SHOW' | 'RESCHEDULE') => {
    setBusy(outcome)
    const r = await api(`/api/interviews/${interviewId}/outcome`, {
      json: { outcome, rating: rating ? Number(rating) : undefined, feedback: feedback || undefined },
    })
    setBusy(null)
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    window.location.reload()
  }
  return (
    <Card className="border-brand-gold">
      <h2 className="font-heading text-title-lg text-primary">How did the interview with {name} go?</h2>
      <div className="mt-3 space-y-3">
        <Field label="Rating (private)">
          {(p) => (
            <Select {...p} value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value="">No rating</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} of 5
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Notes (private)">
          {(p) => <Textarea {...p} value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={2} />}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" loading={busy === 'DONE'} onClick={() => go('DONE')}>
            Move to Interviewed
          </Button>
          <Button size="sm" variant="secondary" loading={busy === 'NO_SHOW'} onClick={() => go('NO_SHOW')}>
            No-show
          </Button>
          <Button size="sm" variant="ghost" loading={busy === 'RESCHEDULE'} onClick={() => go('RESCHEDULE')}>
            Reschedule
          </Button>
        </div>
      </div>
    </Card>
  )
}
