'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function AssessmentReview({ id, score }: { id: string; score: number }) {
  const [note, setNote] = useState('')
  const [val, setVal] = useState(String(score))
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const toast = useToast()
  const go = async (action: 'CONFIRM' | 'ADJUST') => {
    setBusy(action)
    setErr(null)
    const r = await api(`/api/admin/assessments/${id}/review`, {
      json: { action, newScore: action === 'ADJUST' ? Number(val) : undefined, note },
    })
    setBusy(null)
    if (r.error) return setErr(r.error.message)
    toast.show('Review saved. The candidate is notified.')
    setTimeout(() => location.reload(), 500)
  }
  return (
    <div className="flex flex-col gap-md">
      <Field
        label="Note to the candidate"
        helper="The reason for your decision. The candidate sees it."
        error={err}
      >
        {(p) => (
          <Textarea
            {...p}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder='e.g. "Answer 3 was cut off by the recording; scored from the transcript."'
          />
        )}
      </Field>
      <div className="flex flex-wrap items-end gap-sm">
        <Button variant="primary" loading={busy === 'CONFIRM'} onClick={() => go('CONFIRM')}>
          Confirm score
        </Button>
        <span className="mx-xs hidden h-8 w-px bg-outline sm:block" aria-hidden />
        <Field label="New score" className="w-24">
          {(p) => (
            <Input
              {...p}
              inputMode="numeric"
              value={val}
              onChange={(e) => setVal(e.target.value.replace(/\D/g, ''))}
            />
          )}
        </Field>
        <Button variant="secondary" loading={busy === 'ADJUST'} onClick={() => go('ADJUST')}>
          Adjust score
        </Button>
      </div>
    </div>
  )
}
