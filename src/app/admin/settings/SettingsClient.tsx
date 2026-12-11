'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { CurrencyInput, Field, Input } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { formatDateTimeLong } from '@/lib/dates'

export function SettingsClient({
  demoTime,
  offset: o0,
  feeInr,
  feeAed,
  rate,
  tools,
}: {
  demoTime: string
  offset: number
  feeInr: number
  feeAed: number
  rate: number
  tools: boolean
}) {
  const [time, setTime] = useState(demoTime)
  const [offset, setOffset] = useState(o0)
  const [f, setF] = useState({ inr: String(feeInr / 100), aed: String(feeAed / 100), rate: String(rate) })
  const [reset, setReset] = useState(false)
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
  return (
    <div className="grid items-start gap-xl lg:grid-cols-2">
      <Card className="border-warning bg-warning-container/40 lg:order-2">
        <div className="flex items-center justify-between gap-md">
          <h2 className="font-headline text-title-lg text-on-warning-container">Demo environment controls</h2>
          <span className="rounded-sm border border-outline bg-surface-card px-sm py-[2px] text-label-sm">
            Demo only
          </span>
        </div>
        <p className="mt-2 text-body-md text-on-surface">
          Demo time:{' '}
          <span className="font-mono" data-testid="demo-time">
            {time}
          </span>
        </p>
        <p className="text-body-sm text-text-secondary">
          Offset <span className="font-mono">{offset} h</span>. 48-hour timers, monthly unlocks, cool-offs and
          Select deadlines read this clock.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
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
      <Card className="lg:order-1">
        <h2 className="font-headline text-title-lg text-primary">Commercial parameters</h2>
        <div className="mt-md grid gap-md">
          <Field label="Select fee, INR">
            {(p) => (
              <CurrencyInput
                {...p}
                prefix="₹"
                value={f.inr}
                onChange={(e) => setF({ ...f, inr: e.target.value.replace(/[^\d.]/g, '') })}
              />
            )}
          </Field>
          <Field label="Select fee, AED">
            {(p) => (
              <CurrencyInput
                {...p}
                prefix="AED"
                value={f.aed}
                onChange={(e) => setF({ ...f, aed: e.target.value.replace(/[^\d.]/g, '') })}
              />
            )}
          </Field>
          <Field label="INR per AED">
            {(p) => (
              <Input
                {...p}
                className="font-mono"
                value={f.rate}
                onChange={(e) => setF({ ...f, rate: e.target.value.replace(/[^\d.]/g, '') })}
              />
            )}
          </Field>
        </div>
        <Button
          className="mt-3"
          loading={busy}
          onClick={async () => {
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
            if (r.error) toast.show(r.error.message, { tone: 'error' })
            else toast.show('Settings saved.')
          }}
        >
          Save settings
        </Button>
      </Card>
      {tools && (
        <Card className="lg:order-3 lg:col-start-2">
          <h2 className="font-headline text-title-lg text-primary">Reset demo data</h2>
          <p className="mt-1 text-body-md text-on-surface">
            Runs the seed again. Every change made in the demo is lost and everyone is signed out.
          </p>
          <Button variant="danger" className="mt-3" onClick={() => setReset(true)}>
            Reset demo data
          </Button>
        </Card>
      )}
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
          {(p) => (
            <Input
              {...p}
              className="font-mono"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          )}
        </Field>
      </Sheet>
    </div>
  )
}
