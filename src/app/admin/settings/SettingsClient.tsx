'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { CurrencyInput, Field, Input } from '@/components/ui/Field'
import { Card, Section } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { formatDateTimeLong } from '@/lib/dates'

const bad = (v: string) => v.trim() === '' || !Number.isFinite(Number(v)) || Number(v) <= 0

export function SettingsClient({
  demoTime,
  offset: o0,
  feeInr,
  feeAed,
  rate,
  tools,
  access,
}: {
  demoTime: string
  offset: number
  feeInr: number
  feeAed: number
  rate: number
  tools: boolean
  access?: React.ReactNode
}) {
  const [time, setTime] = useState(demoTime)
  const [offset, setOffset] = useState(o0)
  const [saved, setSaved] = useState({
    inr: String(feeInr / 100),
    aed: String(feeAed / 100),
    rate: String(rate),
  })
  const [f, setF] = useState(saved)
  const [reset, setReset] = useState(false)
  const [review, setReview] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const clock = async (json: unknown) => {
    const r = await api<{ offsetHours: number; now: string }>('/api/admin/clock', { json })
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    setOffset(r.data!.offsetHours)
    setTime(formatDateTimeLong(r.data!.now))
    toast.show('Demo clock moved. Timers and expiries follow it.')
  }
  const fields: { key: keyof typeof f; label: string; unit: string }[] = [
    { key: 'inr', label: 'Select fee, INR', unit: '₹' },
    { key: 'aed', label: 'Select fee, AED', unit: 'AED ' },
    { key: 'rate', label: 'INR per AED', unit: '' },
  ]
  const changes = fields.filter((x) => !bad(f[x.key]) && Number(f[x.key]) !== Number(saved[x.key]))
  const errors = fields.filter((x) => bad(f[x.key]))
  const save = async () => {
    setBusy(true)
    const r = await api('/api/admin/settings', {
      method: 'PATCH',
      json: {
        selectFeeInr: Math.round(Number(f.inr) * 100),
        selectFeeAed: Math.round(Number(f.aed) * 100),
        inrPerAed: Number(f.rate),
      },
    })
    setBusy(false)
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    setSaved(f)
    setReview(false)
    toast.show('Settings saved.')
  }
  const changeList = (
    <ul className="divide-y divide-outline">
      {changes.map((c) => (
        <li key={c.key} className="flex flex-wrap items-center justify-between gap-sm py-sm text-body-sm">
          <span className="font-semibold">{c.label}</span>
          <span className="tabular">
            <span className="text-text-secondary line-through">
              {c.unit}
              {saved[c.key]}
            </span>
            {' → '}
            {c.unit}
            {f[c.key]}
          </span>
        </li>
      ))}
    </ul>
  )
  return (
    <>
      <Section
        title="Operational settings"
        description="MIYO Select fees and the reference exchange rate. Review every change before it is saved."
      >
        <Card>
          <div className="grid gap-md md:grid-cols-3">
            {fields.map((x) => (
              <Field
                key={x.key}
                label={x.label}
                error={errors.some((e) => e.key === x.key) ? 'Enter a number above 0.' : null}
              >
                {(p) =>
                  x.key === 'rate' ? (
                    <Input
                      {...p}
                      inputMode="decimal"
                      value={f.rate}
                      onChange={(e) => setF({ ...f, rate: e.target.value.replace(/[^\d.]/g, '') })}
                    />
                  ) : (
                    <CurrencyInput
                      {...p}
                      inputMode="decimal"
                      prefix={x.key === 'inr' ? '₹' : 'AED'}
                      value={f[x.key]}
                      onChange={(e) => setF({ ...f, [x.key]: e.target.value.replace(/[^\d.]/g, '') })}
                    />
                  )
                }
              </Field>
            ))}
          </div>
          <div className="mt-lg border-t border-outline pt-md">
            <h3 className="text-label-md text-on-surface">Pending changes</h3>
            {changes.length ? (
              changeList
            ) : (
              <p className="mt-xs text-body-sm text-text-secondary">None. Saved values are shown above.</p>
            )}
          </div>
          <div className="mt-md flex flex-wrap gap-sm">
            <Button disabled={!changes.length || errors.length > 0} onClick={() => setReview(true)}>
              Review and save
            </Button>
            {changes.length > 0 && (
              <Button variant="ghost" onClick={() => setF(saved)}>
                Discard changes
              </Button>
            )}
          </div>
        </Card>
      </Section>

      {access}

      <Section
        title="Demo tools"
        description="For the sample workspace. The verified workspace always runs on real time."
      >
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Card className="border-warning-border/70">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <h3 className="font-heading text-h3 text-primary">Demo clock</h3>
              <span className="rounded-full bg-warning-container px-[10px] py-[4px] text-label-sm font-semibold text-on-warning-container">
                Demo only
              </span>
            </div>
            <p className="mt-sm text-body-md text-on-surface">
              Demo time: <span data-testid="demo-time">{time}</span>
            </p>
            <p className="text-body-sm text-text-secondary">
              Offset <span>{offset} h</span>. 48-hour timers, monthly unlocks, cool-offs and Select deadlines
              read this clock.
            </p>
            <div className="mt-md flex flex-wrap gap-sm">
              {[1, 12, 49, 8 * 24, 31 * 24].map((h) => (
                <Button key={h} variant="secondary" size="sm" onClick={() => clock({ addHours: h })}>
                  +{h >= 24 && h % 24 === 0 ? `${h / 24} days` : `${h} h`}
                </Button>
              ))}
              <Button variant="ghost" size="sm" onClick={() => clock({ reset: true })}>
                Reset
              </Button>
            </div>
          </Card>
          {tools && (
            <Card className="border-danger-border/70">
              <h3 className="font-heading text-h3 text-primary">Reset demo data</h3>
              <p className="mt-sm text-body-md text-on-surface">
                Runs the seed again. Every change made in the demo is lost and everyone is signed out.
              </p>
              <Button variant="danger" className="mt-md" onClick={() => setReset(true)}>
                Reset demo data
              </Button>
            </Card>
          )}
        </div>
      </Section>

      <Sheet
        open={review}
        onOpenChange={setReview}
        title="Save these settings?"
        description="The new values apply from now on."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReview(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={save}>
              Save settings
            </Button>
          </>
        }
      >
        {changeList}
      </Sheet>

      <Sheet
        open={reset}
        onOpenChange={setReset}
        title="Reset demo data?"
        description="Type RESET to confirm."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReset(false)}>
              Cancel
            </Button>
            <Button
              variant="danger-solid"
              disabled={confirm !== 'RESET'}
              loading={busy}
              onClick={async () => {
                setBusy(true)
                await api('/api/dev/reset', { method: 'POST' })
                window.location.href = '/login'
              }}
            >
              Reset demo data
            </Button>
          </>
        }
      >
        <Field label="Type RESET">
          {(p) => <Input {...p} value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
        </Field>
      </Sheet>
    </>
  )
}
