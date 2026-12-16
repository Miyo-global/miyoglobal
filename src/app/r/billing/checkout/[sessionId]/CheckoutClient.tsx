'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Banknote, CreditCard, Smartphone } from '@/components/icons'
import { Button, LinkButton, Spinner } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Banner, Card } from '@/components/ui/Misc'
import { Wordmark } from '@/components/shell/Wordmark'
import { flashNext } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'

type Line = { description: string; amountMinor: number; tax?: boolean }

export function CheckoutClient({
  id,
  status,
  currency,
  lines,
  amount,
  tax,
  total,
  returnTo,
  company,
}: {
  id: string
  status: string
  currency: 'INR' | 'AED'
  lines: Line[]
  amount: number
  tax: number
  total: number
  expiresAt: string
  returnTo: string | null
  company: string
}) {
  const [method, setMethod] = useState<'CARD' | 'UPI' | 'BANK_TRANSFER'>('CARD')
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '', name: '' })
  const [vpa, setVpa] = useState('')
  const [busy, setBusy] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({})
  const [done, setDone] = useState<
    null | { kind: 'paid'; invoice: string | null } | { kind: 'pending'; ref: string }
  >(null)
  const toSelect = !!returnTo?.startsWith('/r/select')
  const [expired, setExpired] = useState(status === 'EXPIRED')
  const m = (x: number) => formatMoney(x, currency)
  const taxWord = currency === 'INR' ? 'GST' : 'VAT'

  const pay = async () => {
    setError(null)
    setFieldErr({})
    const errs: Record<string, string> = {}
    if (method === 'CARD') {
      if (card.number.replace(/\D/g, '').length < 12) errs.number = 'Enter the 16-digit card number.'
      if (!/^\d{2}\s*\/\s*\d{2}$/.test(card.expiry)) errs.expiry = 'Use MM / YY.'
      if (!/^\d{3,4}$/.test(card.cvc)) errs.cvc = '3 or 4 digits.'
    }
    if (method === 'UPI' && !vpa.includes('@')) errs.vpa = 'A UPI ID looks like name@bank.'
    if (Object.keys(errs).length) return setFieldErr(errs)
    setBusy(true)
    if (method === 'UPI') setWaiting(true)
    const r = await api<{
      status: string
      invoice?: string | null
      reference?: string
      returnTo?: string | null
    }>(`/api/billing/checkout/${id}/confirm`, {
      json: { method, card: method === 'CARD' ? card : undefined, vpa: method === 'UPI' ? vpa : undefined },
    })
    setBusy(false)
    setWaiting(false)
    if (r.error) {
      if (r.error.code === 'CHECKOUT_EXPIRED') return setExpired(true)
      if (r.error.fields) return setFieldErr(r.error.fields)
      return setError(r.error.message)
    }
    if (r.data!.status === 'PENDING') return setDone({ kind: 'pending', ref: r.data!.reference ?? '' })
    setDone({ kind: 'paid', invoice: r.data!.invoice ?? null })
  }

  const successText =
    done?.kind === 'paid'
      ? `Paid ${m(total)} (${m(amount)} + ${m(tax)} ${taxWord}).${done.invoice ? ` Invoice ${done.invoice} is in Billing.` : ''}`
      : ''

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-xl">
      <div className="-mx-lg -mt-lg bg-warning-container px-lg py-sm text-center text-label-md text-on-warning-container sm:-mx-2xl sm:-mt-2xl">
        Test checkout. No real payment is taken.
      </div>
      <div className="flex items-center justify-between">
        <Wordmark href="/r/billing" />
        <span className="text-body-sm text-text-secondary">{company}</span>
      </div>
      {expired ? (
        <Card>
          <h1 className="font-headline text-headline-md text-primary">Checkout expired</h1>
          <p className="mt-2 text-body-md text-on-surface">
            {toSelect
              ? 'This checkout expired or the order changed. Open MIYO Select to start again.'
              : 'This checkout expired. Go back to Billing to start again.'}
          </p>
          <LinkButton href={toSelect ? '/r/select' : '/r/billing'} className="mt-4">
            {toSelect ? 'Open MIYO Select' : 'Back to Billing'}
          </LinkButton>
        </Card>
      ) : done ? (
        <Card>
          <h1 className="font-headline text-headline-md text-primary">
            {done.kind === 'paid' ? 'Payment received' : 'Waiting for your transfer'}
          </h1>
          {done.kind === 'paid' ? (
            <p className="mt-2 text-body-md text-on-surface" role="status">
              {successText}
            </p>
          ) : (
            <p className="mt-2 text-body-md text-on-surface" role="status">
              Payment recorded as pending. Use reference <span className="font-mono">{done.ref}</span>. It
              activates when the MIYO desk confirms the money arrived.
            </p>
          )}
          <Button
            className="mt-4"
            variant="primary"
            onClick={() => {
              if (done.kind === 'paid') flashNext(successText)
              window.location.href = done.kind === 'paid' && returnTo ? returnTo : '/r/billing'
            }}
          >
            {done.kind === 'paid' && returnTo
              ? toSelect
                ? 'Open your order'
                : 'Back to your deck'
              : 'Back to Billing'}
          </Button>
          {done.kind === 'paid' && done.invoice && (
            <Link
              href={`/r/billing/invoices/${done.invoice}`}
              className="ml-3 text-body-sm text-primary underline"
            >
              View invoice
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid items-start gap-xl md:grid-cols-[minmax(0,1fr)_320px]">
          <Card>
            <h1 className="mb-lg font-headline text-headline-md text-primary">Payment method</h1>
            <div role="tablist" className="flex flex-col gap-sm">
              {[
                { k: 'CARD' as const, label: 'Card', Icon: CreditCard },
                ...(currency === 'INR' ? [{ k: 'UPI' as const, label: 'UPI', Icon: Smartphone }] : []),
                { k: 'BANK_TRANSFER' as const, label: 'Bank transfer', Icon: Banknote },
              ].map(({ k, label, Icon }) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={method === k}
                  onClick={() => setMethod(k)}
                  className={cn(
                    'flex min-h-[44px] items-center gap-sm rounded border px-md text-left text-body-sm',
                    method === k ? 'border-2 border-primary text-primary' : 'border-outline text-on-surface',
                  )}
                >
                  <Icon size={16} strokeWidth={1.5} aria-hidden /> {label}
                </button>
              ))}
            </div>
            <div className="mt-4 space-y-3">
              {error && <Banner tone="danger">{error}</Banner>}
              {method === 'CARD' && (
                <>
                  <Field
                    label="Card number"
                    error={fieldErr.number}
                    helper="Test cards only: 4242 4242 4242 4242 succeeds, 4000 0000 0000 0002 is declined. Never enter a real card."
                  >
                    {(p) => (
                      <Input
                        {...p}
                        inputMode="numeric"
                        autoComplete="off"
                        className="font-mono"
                        value={card.number}
                        onChange={(e) =>
                          setCard({ ...card, number: e.target.value.replace(/[^\d ]/g, '').slice(0, 23) })
                        }
                        placeholder="4242 4242 4242 4242"
                      />
                    )}
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Expiry" error={fieldErr.expiry}>
                      {(p) => (
                        <Input
                          {...p}
                          inputMode="numeric"
                          autoComplete="off"
                          className="font-mono"
                          value={card.expiry}
                          onChange={(e) => setCard({ ...card, expiry: e.target.value.slice(0, 7) })}
                          placeholder="MM / YY"
                        />
                      )}
                    </Field>
                    <Field label="CVC" error={fieldErr.cvc}>
                      {(p) => (
                        <Input
                          {...p}
                          inputMode="numeric"
                          autoComplete="off"
                          className="font-mono"
                          value={card.cvc}
                          onChange={(e) =>
                            setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })
                          }
                        />
                      )}
                    </Field>
                  </div>
                  <Field label="Name on card">
                    {(p) => (
                      <Input
                        {...p}
                        autoComplete="cc-name"
                        value={card.name}
                        onChange={(e) => setCard({ ...card, name: e.target.value })}
                      />
                    )}
                  </Field>
                </>
              )}
              {method === 'UPI' &&
                (waiting ? (
                  <div className="flex items-center gap-3 rounded border border-outline p-4" role="status">
                    <Spinner className="h-5 w-5" />
                    <span className="text-body-md text-on-surface">Waiting for approval in your UPI app</span>
                  </div>
                ) : (
                  <Field
                    label="UPI ID"
                    error={fieldErr.vpa}
                    helper="Test IDs: success@miyo approves, failure@miyo declines."
                  >
                    {(p) => (
                      <Input
                        {...p}
                        className="font-mono"
                        value={vpa}
                        onChange={(e) => setVpa(e.target.value.trim())}
                        placeholder="name@bank"
                      />
                    )}
                  </Field>
                ))}
              {method === 'BANK_TRANSFER' && (
                <dl className="grid grid-cols-[140px_1fr] gap-y-1 text-body-sm">
                  <dt className="text-text-secondary">Account name</dt>
                  <dd>
                    {currency === 'INR'
                      ? 'Miyo Global Private Limited'
                      : 'Prime Assets Education & Training Ltd.'}
                  </dd>
                  <dt className="text-text-secondary">Account number</dt>
                  <dd className="font-mono">
                    {currency === 'INR' ? '0000 1234 5678 90' : 'AE00 0000 0000 1234 5678 901'}
                  </dd>
                  <dt className="text-text-secondary">{currency === 'INR' ? 'IFSC' : 'SWIFT'}</dt>
                  <dd className="font-mono">{currency === 'INR' ? 'DEMO0001234' : 'DEMOAEAD'}</dd>
                  <dt className="text-text-secondary">Reference</dt>
                  <dd className="font-mono">MIYO-PAY-{id.slice(-5).toUpperCase()}</dd>
                  <dd className="col-span-2 mt-2 text-on-surface">
                    Demo bank details. Your purchase activates when the MIYO desk marks the transfer as
                    received.
                  </dd>
                </dl>
              )}
            </div>
            <Button size="lg" full className="mt-lg" loading={busy} onClick={pay}>
              {method === 'BANK_TRANSFER' ? 'I have sent the transfer' : `Pay ${m(total)}`}
            </Button>
          </Card>
          <Card>
            <h2 className="text-title-md text-primary">Order summary</h2>
            <ul className="mt-3 space-y-2">
              {lines.map((l, i) => (
                <li key={i} className="flex justify-between gap-4 text-body-sm">
                  <span className={cn(l.tax ? 'text-text-secondary' : 'text-on-surface')}>
                    {l.description}
                  </span>
                  <span className="shrink-0 font-mono">{m(l.amountMinor)}</span>
                </li>
              ))}
              <li className="flex justify-between gap-4 border-t border-outline pt-sm text-title-md text-primary">
                <span>Total</span>
                <span className="font-mono">{m(total)}</span>
              </li>
            </ul>
          </Card>
        </div>
      )}
    </div>
  )
}
