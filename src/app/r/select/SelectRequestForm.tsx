'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Select, Textarea } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { api } from '@/lib/api'

type R = { id: string; title: string; ref: string; mustHaves: string[]; active: boolean }
const SLOTS = [
  'Mon 10:00',
  'Mon 15:00',
  'Tue 10:00',
  'Tue 15:00',
  'Wed 10:00',
  'Wed 15:00',
  'Thu 10:00',
  'Thu 15:00',
  'Fri 10:00',
  'Fri 15:00',
  'Sat 11:00',
]

export function SelectRequestForm({
  canRequest,
  blockReason,
  roles,
  initialRole,
  priceLine,
  payLabel,
}: {
  canRequest: boolean
  blockReason: string | null
  roles: R[]
  initialRole: string | null
  priceLine: string
  payLabel: string
}) {
  const [open, setOpen] = useState(!!initialRole)
  const [roleId, setRoleId] = useState(initialRole ?? roles.find((r) => !r.active)?.id ?? '')
  const role = roles.find((r) => r.id === roleId)
  const [must, setMust] = useState((role?.mustHaves ?? []).join('\n'))
  const [deal, setDeal] = useState('')
  const [ideal, setIdeal] = useState('')
  const [slots, setSlots] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <div>
      <Button variant="accent" disabledReason={blockReason} onClick={() => setOpen(true)}>
        Ask MIYO to shortlist a role
      </Button>
      <Sheet
        wide
        open={open && canRequest}
        onOpenChange={setOpen}
        title="Ask MIYO to shortlist this role"
        description={priceLine}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="accent"
              loading={busy}
              disabled={!roleId}
              onClick={async () => {
                setBusy(true)
                setErr(null)
                const r = await api<{ url: string }>('/api/select', {
                  json: {
                    roleId,
                    brief: {
                      mustHaves: must
                        .split('\n')
                        .map((x) => x.trim())
                        .filter(Boolean)
                        .slice(0, 6),
                      dealBreakers: deal,
                      idealBackground: ideal,
                      interviewAvailability: slots,
                      hiringManagerNotes: notes,
                    },
                  },
                })
                setBusy(false)
                if (r.data) window.location.href = r.data.url
                else setErr(r.error?.message ?? 'Try again.')
              }}
            >
              {payLabel}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {err && (
            <p className="text-body-sm text-danger" role="alert">
              {err}
            </p>
          )}
          <Field label="Role">
            {(p) => (
              <Select
                {...p}
                value={roleId}
                onChange={(e) => {
                  setRoleId(e.target.value)
                  setMust((roles.find((r) => r.id === e.target.value)?.mustHaves ?? []).join('\n'))
                }}
              >
                <option value="">Pick a role</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id} disabled={r.active}>
                    {r.title} ({r.ref}){r.active ? ' · already with the desk' : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Must-haves" helper="One per line. Pre-filled from the role.">
            {(p) => <Textarea {...p} value={must} onChange={(e) => setMust(e.target.value)} rows={4} />}
          </Field>
          <Field label="Deal-breakers">
            {(p) => <Textarea {...p} value={deal} onChange={(e) => setDeal(e.target.value)} rows={2} />}
          </Field>
          <Field label="Ideal background" counter={{ value: ideal.length, max: 400 }}>
            {(p) => (
              <Textarea
                {...p}
                value={ideal}
                maxLength={400}
                onChange={(e) => setIdeal(e.target.value)}
                rows={2}
              />
            )}
          </Field>
          <fieldset>
            <legend className="text-label-md text-on-surface">
              Interview availability (up to 6 weekly slots)
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3">
              {SLOTS.map((s) => (
                <Checkbox
                  key={s}
                  label={<span className="font-mono">{s}</span>}
                  checked={slots.includes(s)}
                  disabled={!slots.includes(s) && slots.length >= 6}
                  onChange={(e) => setSlots(e.target.checked ? [...slots, s] : slots.filter((x) => x !== s))}
                />
              ))}
            </div>
          </fieldset>
          <Field label="Notes for the desk">
            {(p) => <Textarea {...p} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />}
          </Field>
        </div>
      </Sheet>
    </div>
  )
}
