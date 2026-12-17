'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { STAGES, STAGE_LABEL, type Stage } from '@/lib/types'

export function StageMenu({
  matchId,
  stage,
  name,
  hadInterview,
  disabled,
  compact,
}: {
  matchId: string
  stage: string
  name: string
  hadInterview: boolean
  disabled?: string | null
  compact?: boolean
}) {
  const [to, setTo] = useState<Stage | ''>('')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('NOT_A_FIT')
  const [start, setStart] = useState('')
  const [pay, setPay] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const options: Stage[] = [...STAGES.filter((s) => s !== stage), 'CLOSED']
  const go = async () => {
    if (!to) return
    setBusy(true)
    const r = await api(`/api/matches/${matchId}/stage`, {
      json: {
        to,
        note: note || undefined,
        reason: to === 'CLOSED' ? reason : undefined,
        startDate: start || undefined,
        offeredPay: pay || undefined,
      },
    })
    setBusy(false)
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    flashNext(
      to === 'HIRED'
        ? `${name} marked as hired. The MIYO ATS has the record.`
        : `${name} moved to ${STAGE_LABEL[to]}.`,
    )
    window.location.reload()
  }
  if (stage === 'HIRED' || stage === 'CLOSED') return null
  return (
    <>
      <label className="sr-only" htmlFor={`move-${matchId}`}>
        Move {name} to
      </label>
      <Select
        id={`move-${matchId}`}
        disabled={!!disabled}
        title={disabled ?? undefined}
        className={compact ? 'h-11 w-full text-body-sm' : 'h-11 w-48'}
        value=""
        onChange={(e) => setTo(e.target.value as Stage)}
      >
        <option value="">Move to</option>
        {options.map((s) => (
          <option key={s} value={s}>
            {STAGE_LABEL[s]}
          </option>
        ))}
      </Select>
      <Sheet
        open={!!to}
        onOpenChange={(o) => !o && setTo('')}
        title={
          to === 'HIRED'
            ? `Mark ${name} as hired?`
            : to === 'CLOSED'
              ? `Close the conversation with ${name}?`
              : `Move ${name} to ${to ? STAGE_LABEL[to] : ''}?`
        }
        description={
          to === 'HIRED'
            ? `${hadInterview ? '' : 'No interview is recorded. Mark as hired anyway? '}This sends the hire to the MIYO ATS and counts toward the role's openings.`
            : to === 'CLOSED'
              ? `${name} sees the reason. Their profile stays live for other companies.`
              : to === 'OFFER'
                ? `${name} sees a message that you moved them to Offer.`
                : undefined
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setTo('')}>
              Cancel
            </Button>
            <Button
              variant={to === 'CLOSED' ? 'danger-solid' : to === 'HIRED' ? 'accent' : 'primary'}
              loading={busy}
              onClick={go}
            >
              {to === 'HIRED' ? 'Mark as hired' : to === 'CLOSED' ? 'Close conversation' : 'Move'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {to === 'CLOSED' && (
            <Field label="Reason">
              {(p) => (
                <Select {...p} value={reason} onChange={(e) => setReason(e.target.value)}>
                  <option value="NOT_A_FIT">Not a fit</option>
                  <option value="ROLE_CLOSED">Role closed</option>
                  <option value="NO_RESPONSE">No response</option>
                  <option value="OTHER">Other</option>
                </Select>
              )}
            </Field>
          )}
          {to === 'HIRED' && (
            <>
              <Field label="Start date (optional)">
                {(p) => <Input {...p} type="date" value={start} onChange={(e) => setStart(e.target.value)} />}
              </Field>
              <Field label="Offered pay (optional, private)">
                {(p) => (
                  <Input
                    {...p}
                    value={pay}
                    onChange={(e) => setPay(e.target.value)}
                    placeholder="e.g. AED 23,500 a month"
                  />
                )}
              </Field>
            </>
          )}
          <Field label="Note (optional, private)">
            {(p) => <Textarea {...p} value={note} onChange={(e) => setNote(e.target.value)} rows={2} />}
          </Field>
        </div>
      </Sheet>
    </>
  )
}
