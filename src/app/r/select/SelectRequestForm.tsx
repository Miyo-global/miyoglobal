'use client'

import { useEffect, useRef, useState } from 'react'
import { Button, LinkButton } from '@/components/ui/Button'
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Check } from '@/components/icons'
import { cn } from '@/lib/cn'
import { api } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import type { SelectTerms } from '@/lib/select-terms'

type Brief = {
  mustHaves: string[]
  dealBreakers: string
  idealBackground: string
  interviewAvailability: string[]
  hiringManagerNotes: string
}
type R = {
  id: string
  title: string
  ref: string
  facts: string
  mustHaves: string[]
  draft: Brief | null
  active: boolean
}
const SLOTS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  .flatMap((d) => [`${d} 10:00`, `${d} 15:00`])
  .concat('Sat 11:00')

const briefFor = (r: R | undefined): Brief =>
  r?.draft ?? {
    mustHaves: r?.mustHaves ?? [],
    dealBreakers: '',
    idealBackground: '',
    interviewAvailability: [],
    hiringManagerNotes: '',
  }
const three = (m: string[]) => [m[0] ?? '', m[1] ?? '', m[2] ?? '', ...m.slice(3)]

export function SelectRequestForm({
  blockReason,
  blockHref,
  canPay,
  ownerName,
  terms: initialTerms,
  dueIfPaidNow,
  zoneLabel,
  roles,
  initialRole,
  live,
}: {
  live: boolean
  blockReason: string | null
  blockHref: string | null
  canPay: boolean
  ownerName: string
  terms: SelectTerms
  dueIfPaidNow: string
  zoneLabel: string
  roles: R[]
  initialRole: string | null
}) {
  const free = roles.filter((r) => !r.active)
  const first = free.find((r) => r.id === initialRole)?.id ?? (free.find((r) => r.draft) ?? free[0])?.id ?? ''
  const [roleId, setRoleId] = useState(first)
  const role = roles.find((r) => r.id === roleId)
  const [f, setF] = useState(() => briefFor(role))
  const [step, setStep] = useState<'write' | 'review'>('write')
  const [approved, setApproved] = useState(false)
  const [terms, setTerms] = useState(initialTerms)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(role?.draft ? 'Picked up where you left off.' : null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (step === 'review') heading.current?.focus()
  }, [step])

  if (blockReason)
    return (
      <div className="flex flex-wrap items-center justify-between gap-md rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
        <p className="text-body-md text-on-surface">{blockReason}</p>
        {blockHref && <LinkButton href={blockHref}>Continue</LinkButton>}
      </div>
    )

  const clean: Brief = { ...f, mustHaves: f.mustHaves.map((x) => x.trim()).filter(Boolean) }
  const ready = !!roleId && clean.mustHaves.length >= 3
  const m = (x: number) => formatMoney(x, terms.currency)
  const progress: [string, string, boolean][] = [
    ['Role', role ? role.title : 'Pick a role', !!role],
    ['Must-haves', `${Math.min(3, clean.mustHaves.length)} of 3 written`, clean.mustHaves.length >= 3],
    [
      'Interview times',
      f.interviewAvailability.length ? `${f.interviewAvailability.length} picked` : 'Optional',
      f.interviewAvailability.length > 0,
    ],
    [
      'Scope and approval',
      step === 'review' && approved ? 'Approved' : canPay ? 'You approve' : `${ownerName} approves`,
      step === 'review' && approved,
    ],
    ['Payment', live ? 'Invoice and bank transfer' : 'Test checkout', false],
  ]
  const rail = (
    <aside aria-label="Fee and approval" className="flex flex-col gap-5 lg:sticky lg:top-xl">
      <div className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
        <h3 className="font-heading text-title-lg text-primary">Fee and approval</h3>
        <dl className="mt-md flex flex-col gap-xs text-body-sm">
          <div className="flex justify-between gap-md">
            <dt className="text-text-secondary">Role fee</dt>
            <dd className="tabular">{m(terms.feeMinor)}</dd>
          </div>
          <div className="flex justify-between gap-md">
            <dt className="text-text-secondary">Tax</dt>
            <dd className="tabular">{m(terms.taxMinor)}</dd>
          </div>
          <div className="mt-xs flex justify-between gap-md border-t border-outline pt-sm text-body-md font-semibold text-primary">
            <dt>Total</dt>
            <dd className="tabular">{m(terms.totalMinor)}</dd>
          </div>
        </dl>
        <p className="mt-md text-body-sm text-text-secondary">
          {terms.minimum} to {terms.maximum} people by {dueIfPaidNow} ({zoneLabel}) if paid today. Interview
          requests are included.
        </p>
        <ol className="mt-lg flex flex-col gap-sm border-t border-outline pt-md" aria-label="Brief steps">
          {progress.map(([k, v, done], i) => (
            <li key={k} className="flex items-start gap-sm">
              <span
                aria-hidden
                className={cn(
                  'tabular mt-[1px] inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-label-sm',
                  done
                    ? 'border-success bg-success-container text-success'
                    : 'border-outline text-text-secondary',
                )}
              >
                {done ? <Check size={14} strokeWidth={2.6} /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-label-md text-on-surface">{k}</span>
                <span className="block text-label-sm text-text-secondary">
                  {v}
                  <span className="sr-only">{done ? ', done' : ''}</span>
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <p className="px-xs text-label-sm text-text-secondary">
        {live
          ? 'After you approve, the desk sends an invoice. Pay it by bank transfer from your bank; the app never takes payment.'
          : 'Sample workspace: the checkout is a test. No money moves.'}
      </p>
    </aside>
  )
  const layout = (main: React.ReactNode) => (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
      <div className="min-w-0 rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">{main}</div>
      {rail}
    </div>
  )
  const stepHead = (n: number, title: string, hint?: string) => (
    <div className="mb-md flex items-start gap-md">
      <span
        aria-hidden
        className="tabular inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-label-md text-on-primary"
      >
        {n}
      </span>
      <div className="min-w-0">
        <p className="font-heading text-title-md text-primary">{title}</p>
        {hint && <p className="text-body-sm text-text-secondary">{hint}</p>}
      </div>
    </div>
  )

  const save = async () => {
    setBusy('save')
    setError(null)
    const r = await api('/api/select/draft', { method: 'PUT', json: { roleId, brief: clean } })
    setBusy(null)
    if (r.error) setError(r.error.message)
    else
      setSaved(
        canPay
          ? 'Draft saved. Nothing is ordered yet.'
          : `Draft saved. ${ownerName} can open this page, approve it and pay.`,
      )
    return !r.error
  }

  const order = async () => {
    setBusy('order')
    setError(null)
    const r = await api<{ url: string }>('/api/select', {
      json: { roleId, brief: clean, approved, quotedTotalMinor: terms.totalMinor },
    })
    if (r.data) {
      window.location.href = r.data.url
      return
    }
    setBusy(null)
    if (r.error?.code === 'PRICE_CHANGED') {
      const total = Number(r.error.totalMinor)
      const feeMinor = Math.round((total * terms.feeMinor) / terms.totalMinor)
      setTerms({ ...terms, totalMinor: total, feeMinor, taxMinor: total - feeMinor })
      setApproved(false)
    }
    setError(r.error?.message ?? 'That did not go through. Try again.')
  }

  const alert = error && (
    <p role="alert" className="rounded bg-danger-container p-md text-body-sm text-danger">
      {error}
    </p>
  )

  if (step === 'review')
    return layout(
      <div className="flex flex-col gap-lg" data-testid="brief-review">
        <div className="flex items-start gap-md">
          <span
            aria-hidden
            className="tabular inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-label-md text-on-primary"
          >
            4
          </span>
          <h3
            ref={heading}
            tabIndex={-1}
            className="font-heading text-title-lg text-primary focus:outline-none"
          >
            Check and approve
          </h3>
        </div>
        <dl className="divide-y divide-outline border-y border-outline text-body-sm">
          {(
            [
              ['Role', `${role?.title} (${role?.ref})`],
              ['Details', role?.facts],
              [
                'Must-haves',
                <ul key="m" className="list-disc pl-lg">
                  {clean.mustHaves.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>,
              ],
              ['Deal-breakers', clean.dealBreakers || 'None'],
              ['Interview times', clean.interviewAvailability.join(', ') || 'To be agreed with the desk'],
              [
                'Price',
                `${formatMoney(terms.feeMinor, terms.currency)} + ${formatMoney(terms.taxMinor, terms.currency)} tax = ${formatMoney(terms.totalMinor, terms.currency)}`,
              ],
              [
                'Delivery',
                `${terms.minimum} to ${terms.maximum} people by ${dueIfPaidNow} (${zoneLabel}) if you pay today. Days count from payment.`,
              ],
              ['Who counts', 'People who meet your must-haves and agreed to be shown to you for this role.'],
              ['If we fall short', terms.remedy],
              [
                'If you need to change it later',
                'Write to the desk. They agree a new price and date with you first.',
              ],
              ['If you cancel', 'Full refund until the desk adds the first person.'],
              ['Not promised', 'That someone attends, accepts or is hired.'],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="grid gap-xs py-md sm:grid-cols-[180px_1fr] sm:gap-lg">
              <dt className="text-text-secondary">{k}</dt>
              <dd className="text-on-surface">{v}</dd>
            </div>
          ))}
        </dl>
        <Checkbox
          label="I approve this brief and these terms for our company."
          checked={approved}
          onChange={(e) => setApproved(e.target.checked)}
        />
        {alert}
        <div className="flex flex-wrap gap-md">
          <Button size="lg" loading={busy === 'order'} disabled={!approved} onClick={order}>
            {live ? 'Approve and send to the desk' : 'Continue to test payment'}
          </Button>
          <Button size="lg" variant="secondary" disabled={!!busy} onClick={() => setStep('write')}>
            Change something
          </Button>
        </div>
        <p className="text-body-sm text-text-secondary">
          {live
            ? 'Nothing is charged here. The desk sends an invoice for bank transfer.'
            : 'This is a test checkout. No money moves.'}
        </p>
      </div>,
    )

  return layout(
    <form
      className="flex flex-col gap-xl"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!canPay) return void save()
        if (await save()) setStep('review')
      }}
    >
      <div>
        {stepHead(1, 'Role', 'One role per search.')}
        <Field label="Role" helper={role?.facts}>
          {(p) => (
            <Select
              {...p}
              required
              value={roleId}
              onChange={(e) => {
                const r = roles.find((x) => x.id === e.target.value)
                setRoleId(e.target.value)
                setF(briefFor(r))
                setSaved(r?.draft ? 'Picked up where you left off.' : null)
              }}
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id} disabled={r.active}>
                  {r.title} ({r.ref}){r.active ? ', already with the desk' : ''}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <fieldset className="flex flex-col gap-lg border-t border-outline pt-xl">
        <legend className="sr-only">Three must-haves</legend>
        {stepHead(
          2,
          'Three must-haves',
          'Things we can check on a call. We only count people who meet all of them.',
        )}
        <div className="flex flex-col gap-sm">
          {three(f.mustHaves).map((m, i) => (
            <Input
              key={i}
              aria-label={`Must-have ${i + 1}`}
              maxLength={120}
              required={i < 3}
              value={m}
              onChange={(e) =>
                setF({ ...f, mustHaves: three(f.mustHaves).map((x, j) => (j === i ? e.target.value : x)) })
              }
            />
          ))}
        </div>
        <Field label="Deal-breakers (optional)" counter={{ value: f.dealBreakers.length, max: 400 }}>
          {(p) => (
            <Textarea
              {...p}
              rows={2}
              maxLength={400}
              value={f.dealBreakers}
              onChange={(e) => setF({ ...f, dealBreakers: e.target.value })}
            />
          )}
        </Field>
        <Field label="Ideal background (optional)" counter={{ value: f.idealBackground.length, max: 400 }}>
          {(p) => (
            <Textarea
              {...p}
              rows={2}
              maxLength={400}
              value={f.idealBackground}
              onChange={(e) => setF({ ...f, idealBackground: e.target.value })}
            />
          )}
        </Field>
      </fieldset>
      <fieldset className="border-t border-outline pt-xl">
        <legend className="sr-only">Times you can interview, {zoneLabel} (up to 6)</legend>
        {stepHead(
          3,
          'Interview times',
          `${zoneLabel}, up to 6. The desk offers these to the people you pick.`,
        )}
        <div className="flex flex-wrap gap-sm">
          {SLOTS.map((s) => {
            const on = f.interviewAvailability.includes(s)
            const off = !on && f.interviewAvailability.length >= 6
            return (
              <label
                key={s}
                className={cn(
                  'tabular relative inline-flex min-h-[44px] cursor-pointer items-center gap-xs rounded-full border px-md text-label-md has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-focus',
                  on
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-field bg-surface-card text-on-surface hover:border-navy-500',
                  off && 'cursor-not-allowed opacity-50',
                )}
              >
                <input
                  type="checkbox"
                  className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-not-allowed"
                  checked={on}
                  disabled={off}
                  onChange={(e) =>
                    setF({
                      ...f,
                      interviewAvailability: e.target.checked
                        ? [...f.interviewAvailability, s]
                        : f.interviewAvailability.filter((x) => x !== s),
                    })
                  }
                />
                {on && <Check size={16} strokeWidth={2.4} aria-hidden />}
                {s}
              </label>
            )
          })}
        </div>
        <div className="mt-lg">
          <Field label="Notes for the desk (optional)">
            {(p) => (
              <Textarea
                {...p}
                rows={2}
                maxLength={1000}
                value={f.hiringManagerNotes}
                onChange={(e) => setF({ ...f, hiringManagerNotes: e.target.value })}
              />
            )}
          </Field>
        </div>
      </fieldset>
      {alert}
      <p aria-live="polite" className="text-body-sm text-text-secondary empty:hidden">
        {saved}
      </p>
      <div className="flex flex-wrap gap-md border-t border-outline pt-xl">
        {canPay ? (
          <>
            <Button type="submit" size="lg" loading={busy === 'save'} disabled={!ready}>
              Review brief and price
            </Button>
            <Button type="button" size="lg" variant="secondary" disabled={!!busy || !roleId} onClick={save}>
              Save for later
            </Button>
          </>
        ) : (
          <Button type="submit" size="lg" loading={busy === 'save'} disabled={!roleId}>
            Save for {ownerName.split(' ')[0]} to approve
          </Button>
        )}
      </div>
    </form>,
  )
}
