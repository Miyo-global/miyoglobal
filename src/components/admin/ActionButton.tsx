'use client'

import { useState } from 'react'
import { Button, type ButtonVariant } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

type Extra = {
  name: string
  label: string
  type: 'text' | 'number' | 'select'
  options?: { value: string; label: string }[]
  initial?: string
}

export function ActionButton({
  url,
  label,
  variant = 'secondary',
  size = 'sm',
  body = {},
  noteField,
  noteLabel = 'Note',
  confirmTitle,
  confirmText,
  extra = [],
  done = 'Done.',
}: {
  url: string
  label: string
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  body?: Record<string, unknown>
  noteField?: string
  noteLabel?: string
  confirmTitle?: string
  confirmText?: string
  extra?: Extra[]
  done?: string
}) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [vals, setVals] = useState<Record<string, string>>(
    Object.fromEntries(extra.map((e) => [e.name, e.initial ?? e.options?.[0]?.value ?? ''])),
  )
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const toast = useToast()
  const needsSheet = !!noteField || !!confirmTitle || extra.length > 0
  const run = async () => {
    setBusy(true)
    setErr(null)
    const payload: Record<string, unknown> = { ...body }
    if (noteField) payload[noteField] = note
    for (const e of extra) payload[e.name] = e.type === 'number' ? Number(vals[e.name]) : vals[e.name]
    const r = await api(url, { json: payload })
    setBusy(false)
    if (r.error) {
      if (needsSheet) setErr(r.error.message)
      else toast.show(r.error.message, { tone: 'error' })
      return
    }
    flashNext(done)
    window.location.reload()
  }
  return (
    <>
      <Button
        variant={variant}
        size={size}
        loading={busy && !needsSheet}
        onClick={() => (needsSheet ? setOpen(true) : run())}
      >
        {label}
      </Button>
      {needsSheet && (
        <Sheet
          open={open}
          onOpenChange={setOpen}
          title={confirmTitle ?? label}
          description={confirmText}
          footer={
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                variant={variant === 'danger' ? 'danger-solid' : 'primary'}
                loading={busy}
                onClick={run}
              >
                {label}
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            {err && (
              <p role="alert" className="text-body-sm text-danger">
                {err}
              </p>
            )}
            {extra.map((e) => (
              <Field key={e.name} label={e.label}>
                {(p) =>
                  e.type === 'select' ? (
                    <Select
                      {...p}
                      value={vals[e.name]}
                      onChange={(ev) => setVals({ ...vals, [e.name]: ev.target.value })}
                    >
                      {e.options!.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      {...p}
                      inputMode={e.type === 'number' ? 'numeric' : undefined}
                      className={e.type === 'number' ? 'font-mono' : ''}
                      value={vals[e.name]}
                      onChange={(ev) => setVals({ ...vals, [e.name]: ev.target.value })}
                    />
                  )
                }
              </Field>
            ))}
            {noteField && (
              <Field label={noteLabel}>
                {(p) => <Textarea {...p} value={note} onChange={(ev) => setNote(ev.target.value)} rows={3} />}
              </Field>
            )}
          </div>
        </Sheet>
      )}
    </>
  )
}
