'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import type { Currency } from '@/lib/types'

type P = { code: string; name: string; price: number; unlocks: number; roles: number; seats: number }
type Q = {
  amount: number
  tax: { total: number; lines: { label: string; amountMinor: number }[]; type: string }
  total: number
  extra: { periodLabel?: string; monthly?: number; planName?: string }
}
const ORDER = ['FREE', 'GROWTH', 'TEAM', 'ENTERPRISE']

export function BillingActions({
  canPay,
  currency,
  current,
  plans,
  openChange,
  openBuy,
  unit,
  taxPreview,
}: {
  canPay: boolean
  currency: Currency
  current: string
  plans: P[]
  openChange: boolean
  openBuy: boolean
  unit: number
  taxPreview: { q: number; amount: number; tax: number }[]
}) {
  const [change, setChange] = useState(openChange)
  const [buy, setBuy] = useState(openBuy)
  const [pick, setPick] = useState<P | null>(null)
  const [q, setQ] = useState<Q | null>(null)
  const [qty, setQty] = useState(5)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const taxWord = currency === 'INR' ? 'GST' : 'VAT'
  const up = (p: P) => ORDER.indexOf(p.code) > ORDER.indexOf(current)

  useEffect(() => {
    if (!pick || !up(pick) || pick.code === 'ENTERPRISE') return setQ(null)
    void api<Q>('/api/billing/quote', { json: { purpose: 'SUBSCRIPTION', planCode: pick.code } }).then((r) =>
      setQ(r.data ?? null),
    )
  }, [pick])

  const go = async (json: unknown) => {
    setBusy(true)
    setErr(null)
    const r = await api<{ url: string }>('/api/billing/checkout', { json })
    setBusy(false)
    if (r.data) window.location.href = r.data.url
    else setErr(r.error?.message ?? 'Try again.')
  }

  const p = taxPreview.find((x) => x.q === qty)!
  return (
    <>
      {canPay ? (
        <div className="flex flex-wrap gap-sm">
          <Button variant="primary" onClick={() => setChange(true)}>
            Change plan
          </Button>
          <Button variant="secondary" onClick={() => setBuy(true)}>
            Buy unlocks
          </Button>
        </div>
      ) : (
        <p className="text-body-sm text-on-surface">
          Only the company owner or an admin can change the plan or pay.
        </p>
      )}
      <Sheet
        wide
        open={change}
        onOpenChange={(o) => {
          setChange(o)
          if (!o) setPick(null)
        }}
        title="Change plan"
        description={`Prices are per month + ${currency === 'INR' ? '18% GST' : '5% VAT'}. Upgrades start today, pro-rated. Lower plans start next month.`}
        footer={
          pick ? (
            <>
              <Button variant="secondary" onClick={() => setPick(null)}>
                Back
              </Button>
              {pick.code === 'ENTERPRISE' ? (
                <a
                  href="mailto:beta@miyoglobal.com"
                  className="inline-flex h-10 items-center justify-center rounded bg-primary px-4 text-body-sm font-medium text-on-primary"
                >
                  Talk to us
                </a>
              ) : up(pick) ? (
                <Button
                  variant="accent"
                  loading={busy}
                  disabled={!q}
                  onClick={() => go({ purpose: 'SUBSCRIPTION', planCode: pick.code })}
                >
                  {q ? `Pay ${formatMoney(q.total, currency)}` : 'Working'}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  loading={busy}
                  onClick={async () => {
                    setBusy(true)
                    const r = await api<{ message: string }>('/api/billing/downgrade', {
                      json: { planCode: pick.code },
                    })
                    setBusy(false)
                    if (r.error) return setErr(r.error.message)
                    flashNext(r.data!.message)
                    location.reload()
                  }}
                >
                  Schedule {pick.name}
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {err && <p className="mb-2 text-body-sm text-danger">{err}</p>}
        {!pick ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {plans.map((x) => (
              <li key={x.code}>
                <button
                  disabled={x.code === current}
                  onClick={() => setPick(x)}
                  className={cn(
                    'w-full rounded-md border p-4 text-left',
                    x.code === current
                      ? 'border-primary bg-navy-50'
                      : 'border-outline bg-surface-card hover:border-navy-300',
                  )}
                >
                  <p className="font-semibold text-on-surface">
                    {x.name}{' '}
                    {x.code === current && (
                      <span className="text-body-sm font-normal text-text-secondary">· current</span>
                    )}
                  </p>
                  <p className="font-mono text-body-md text-on-surface">
                    {x.code === 'ENTERPRISE'
                      ? 'Custom'
                      : x.price
                        ? `${formatMoney(x.price, currency)} / month`
                        : 'Free'}
                  </p>
                  <p className="text-body-sm text-text-secondary">
                    {x.unlocks === -1 ? 'Custom unlocks' : `${x.unlocks} unlocks a month`} ·{' '}
                    {x.roles === -1
                      ? 'unlimited roles'
                      : `${x.roles} open ${x.roles === 1 ? 'role' : 'roles'}`}{' '}
                    · {x.seats === -1 ? 'unlimited seats' : `${x.seats} ${x.seats === 1 ? 'seat' : 'seats'}`}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        ) : pick.code === 'ENTERPRISE' ? (
          <p className="text-body-md text-on-surface">
            Enterprise is set up by the MIYO team. Write to beta@miyoglobal.com.
          </p>
        ) : up(pick) ? (
          q ? (
            <p className="text-body-md text-on-surface">
              {pick.name} from today: {formatMoney(q.amount, currency)} + {formatMoney(q.tax.total, currency)}{' '}
              {taxWord} = <span className="font-mono font-semibold">{formatMoney(q.total, currency)}</span>{' '}
              for {q.extra.periodLabel}, then {formatMoney(q.extra.monthly ?? 0, currency)} a month.
            </p>
          ) : (
            <p className="text-body-md text-on-surface">Working out the pro-rated price</p>
          )
        ) : (
          <p className="text-body-md text-on-surface">
            You&apos;ll move to {pick.name} at the start of next month and keep your current plan until then.
            No refund for this month.
          </p>
        )}
      </Sheet>
      <Sheet
        open={buy}
        onOpenChange={setBuy}
        title="Buy unlocks"
        description={`${formatMoney(unit, currency)} per unlock + ${taxWord}. Purchased unlocks don't expire and are used after your plan unlocks.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setBuy(false)}>
              Cancel
            </Button>
            <Button
              variant="accent"
              loading={busy}
              onClick={() => go({ purpose: 'EXTRA_UNLOCKS', quantity: qty })}
            >
              Pay {formatMoney(p.amount + p.tax, currency)}
            </Button>
          </>
        }
      >
        {err && <p className="mb-2 text-body-sm text-danger">{err}</p>}
        <fieldset>
          <legend className="mb-sm text-label-md text-on-surface">Quantity</legend>
          <div className="grid grid-cols-2 gap-sm sm:grid-cols-4">
            {[1, 5, 10, 25].map((n) => (
              <label
                key={n}
                className={cn(
                  'flex min-h-[64px] cursor-pointer flex-col items-center justify-center rounded border px-sm text-center',
                  qty === n
                    ? 'border-primary bg-navy-50'
                    : 'border-outline bg-surface-card hover:border-navy-300',
                )}
              >
                <input
                  type="radio"
                  name="unlock-qty"
                  className="sr-only"
                  checked={qty === n}
                  onChange={() => setQty(n)}
                  aria-label={`${n} ${n === 1 ? 'unlock' : 'unlocks'}`}
                />
                <span className="font-mono text-title-md text-primary">{n}</span>
                <span className="text-label-sm text-text-secondary">{n === 1 ? 'unlock' : 'unlocks'}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <dl className="mt-3 space-y-1 font-mono text-body-sm">
          <div className="flex justify-between">
            <dt>Unlocks</dt>
            <dd>{formatMoney(p.amount, currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{taxWord}</dt>
            <dd>{formatMoney(p.tax, currency)}</dd>
          </div>
          <div className="flex justify-between border-t border-outline pt-1 font-semibold">
            <dt>Total</dt>
            <dd>{formatMoney(p.amount + p.tax, currency)}</dd>
          </div>
        </dl>
      </Sheet>
    </>
  )
}

export function CancelDowngrade({ to, keep }: { to: string; keep: string }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Cancel downgrade
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={`Stay on ${keep}?`}
        description={`The move to ${to} is cancelled. ${keep} renews as normal at the start of next month.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep the downgrade
            </Button>
            <Button
              loading={busy}
              onClick={async () => {
                setBusy(true)
                const r = await api('/api/billing/downgrade', { method: 'DELETE' })
                setBusy(false)
                if (r.error) return toast.show(r.error.message, { tone: 'error' })
                flashNext(`Downgrade cancelled. You stay on ${keep}.`)
                location.reload()
              }}
            >
              Stay on {keep}
            </Button>
          </>
        }
      />
    </>
  )
}

export function BillingDetails({
  canEdit,
  currency,
  initial,
}: {
  canEdit: boolean
  currency: Currency
  initial: { billingName: string; billingAddress: string; taxId: string }
}) {
  const [f, setF] = useState(initial)
  const [err, setErr] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <Card>
      <h2 className="text-title-md text-primary">Billing details</h2>
      <p className="text-body-sm text-text-secondary">Printed on every invoice.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Billing name" error={err.billingName}>
          {(p) => (
            <Input
              {...p}
              value={f.billingName}
              disabled={!canEdit}
              onChange={(e) => setF({ ...f, billingName: e.target.value })}
            />
          )}
        </Field>
        <Field
          label={currency === 'INR' ? 'GSTIN' : 'TRN'}
          error={err.taxId}
          helper={currency === 'INR' ? '15 characters, e.g. 36AABCN1234F1Z5' : '15 digits'}
        >
          {(p) => (
            <Input
              {...p}
              mono
              value={f.taxId}
              disabled={!canEdit}
              onChange={(e) => setF({ ...f, taxId: e.target.value.toUpperCase() })}
            />
          )}
        </Field>
        <Field label="Address" error={err.billingAddress} className="sm:col-span-2">
          {(p) => (
            <Textarea
              {...p}
              value={f.billingAddress}
              disabled={!canEdit}
              onChange={(e) => setF({ ...f, billingAddress: e.target.value })}
              rows={2}
            />
          )}
        </Field>
      </div>
      {canEdit && (
        <Button
          className="mt-3"
          loading={busy}
          onClick={async () => {
            setBusy(true)
            const r = await api('/api/billing/details', { method: 'PATCH', json: f })
            setBusy(false)
            if (r.error) return setErr(r.error.fields ?? { billingName: r.error.message })
            setErr({})
            toast.show('Billing details saved.')
          }}
        >
          Save billing details
        </Button>
      )}
    </Card>
  )
}
