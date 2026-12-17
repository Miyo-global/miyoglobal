'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { CurrencyInput } from '@/components/ui/Field'
import { Section } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { Table, Td, Th, Tr } from '@/components/ui/Table'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { formatMoney } from '@/lib/money'

type P = {
  code: string
  name: string
  inr: number
  aed: number
  unlocks: number
  roles: number
  seats: number
}

const EDITABLE = ['GROWTH', 'TEAM']
const toMinor = (v: string) => Math.round(Number(v) * 100)
const invalid = (v: string) => v.trim() === '' || !Number.isFinite(Number(v)) || Number(v) < 0
const count = (n: number) => (n === -1 ? 'Custom' : String(n))

export function PlansEditor({
  plans,
  extraInr,
  extraAed,
}: {
  plans: P[]
  extraInr: number
  extraAed: number
}) {
  const [aed, setAed] = useState<Record<string, string>>(
    Object.fromEntries(plans.map((p) => [p.code, String(p.aed / 100)])),
  )
  const [saved, setSaved] = useState<Record<string, number>>({
    ...Object.fromEntries(plans.map((p) => [p.code, p.aed])),
    EXTRA: extraAed,
  })
  const [extra, setExtra] = useState(String(extraAed / 100))
  const [busy, setBusy] = useState(false)
  const [review, setReview] = useState(false)
  const toast = useToast()

  const fields = [
    ...plans
      .filter((p) => EDITABLE.includes(p.code))
      .map((p) => ({ key: p.code, name: p.name, v: aed[p.code] })),
    { key: 'EXTRA', name: 'Additional unlock', v: extra },
  ]
  const errors = fields.filter((f) => invalid(f.v))
  const changes = fields.filter((f) => !invalid(f.v) && toMinor(f.v) !== saved[f.key])
  const err = (key: string) => errors.some((e) => e.key === key)

  const save = async () => {
    setBusy(true)
    const r = await api('/api/admin/plans', {
      method: 'PATCH',
      json: {
        plans: Object.entries(aed).map(([code, v]) => ({
          code,
          priceAedMinor: toMinor(v),
        })),
        extraUnlockAed: toMinor(extra),
      },
    })
    setBusy(false)
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    setSaved({ ...saved, ...Object.fromEntries(changes.map((c) => [c.key, toMinor(c.v)])) })
    setReview(false)
    toast.show('AED prices saved for new checkouts.')
  }

  const aedInput = (code: string, name: string, value: string, set: (v: string) => void) => (
    <div className="ml-auto w-36">
      <CurrencyInput
        aria-label={name}
        aria-invalid={err(code) || undefined}
        prefix="AED"
        value={value}
        onChange={(e) => set(e.target.value.replace(/[^\d.]/g, ''))}
      />
    </div>
  )

  return (
    <div className="flex flex-col gap-xl">
      <Section
        title="Plans side by side"
        description="Allowances match in both markets. India prices (18% GST) follow the live pricing page and are fixed here; UAE prices (5% VAT) can be edited."
      >
        <Table label="Plans and prices">
          <thead>
            <tr>
              <Th>Plan</Th>
              <Th num>India, INR</Th>
              <Th num>UAE, AED</Th>
              <Th num>Unlocks a month</Th>
              <Th num>Open roles</Th>
              <Th num>Seats</Th>
            </tr>
          </thead>
          <tbody>
            {plans.map((p) => (
              <Tr key={p.code}>
                <Td className="whitespace-nowrap font-semibold">{p.name}</Td>
                <Td num className="whitespace-nowrap">
                  {p.code === 'ENTERPRISE' ? 'Custom' : formatMoney(p.inr, 'INR')}
                </Td>
                <Td num className="whitespace-nowrap">
                  {EDITABLE.includes(p.code)
                    ? aedInput(p.code, `${p.name} AED price`, aed[p.code], (v) =>
                        setAed({ ...aed, [p.code]: v }),
                      )
                    : p.code === 'ENTERPRISE'
                      ? 'Custom'
                      : 'AED 0'}
                </Td>
                <Td num>{count(p.unlocks)}</Td>
                <Td num>{count(p.roles)}</Td>
                <Td num>{count(p.seats)}</Td>
              </Tr>
            ))}
            <Tr>
              <Td className="whitespace-nowrap font-semibold">Additional unlock, each</Td>
              <Td num className="whitespace-nowrap">
                {formatMoney(extraInr, 'INR')}
              </Td>
              <Td num>{aedInput('EXTRA', 'Extra unlock AED price', extra, setExtra)}</Td>
              <Td num>1</Td>
              <Td num>-</Td>
              <Td num>-</Td>
            </Tr>
          </tbody>
        </Table>
      </Section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
          <h2 className="font-heading text-h2 text-primary">Pending changes</h2>
          {errors.length > 0 && (
            <ul role="alert" className="mt-md flex flex-col gap-xs text-body-sm text-danger">
              {errors.map((e) => (
                <li key={e.key}>{e.name}: enter a price of 0 or more.</li>
              ))}
            </ul>
          )}
          {changes.length ? (
            <ul className="mt-md divide-y divide-outline">
              {changes.map((c) => (
                <li key={c.key} className="flex flex-wrap items-center justify-between gap-sm py-sm">
                  <span className="font-semibold">{c.name}</span>
                  <span className="tabular text-body-sm">
                    <span className="text-text-secondary line-through">
                      {formatMoney(saved[c.key], 'AED')}
                    </span>
                    {' → '}
                    {formatMoney(toMinor(c.v), 'AED')}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            !errors.length && (
              <p className="mt-sm text-body-md text-text-secondary">
                No changes yet. Edit a UAE price above to see its effect here.
              </p>
            )
          )}
        </div>
        <div className="flex flex-col gap-md rounded-xl bg-primary p-[26px] text-on-primary">
          <h2 className="font-heading text-h2 text-on-primary">Save AED prices</h2>
          <p className="text-body-sm text-navy-100">
            Changes apply to new checkouts only. You review every change before it is saved.
          </p>
          <Button
            variant="accent"
            full
            disabled={!changes.length || errors.length > 0}
            onClick={() => setReview(true)}
          >
            Review and save
          </Button>
        </div>
      </div>

      <Sheet
        open={review}
        onOpenChange={setReview}
        title="Save these AED prices?"
        description="They apply to new UAE checkouts from now on. India prices do not change."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReview(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={save}>
              Save AED prices
            </Button>
          </>
        }
      >
        <ul className="divide-y divide-outline">
          {changes.map((c) => (
            <li key={c.key} className="flex flex-wrap items-center justify-between gap-sm py-sm">
              <span className="font-semibold">{c.name}</span>
              <span className="tabular">
                {formatMoney(saved[c.key], 'AED')} → {formatMoney(toMinor(c.v), 'AED')}
              </span>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}
