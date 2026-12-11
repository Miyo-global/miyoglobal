'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { CurrencyInput } from '@/components/ui/Field'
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
  const [extra, setExtra] = useState(String(extraAed / 100))
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const card = 'flex flex-col gap-lg rounded-md border border-outline bg-surface-card p-xl'
  const label = (p: (typeof plans)[number]) =>
    `${p.name} (${p.unlocks === -1 ? 'custom' : p.unlocks} unlocks/mo)`
  return (
    <div className="grid items-start gap-xl lg:grid-cols-2">
      <section className={card}>
        <div className="flex items-center justify-between gap-md">
          <h2 className="font-headline text-title-lg text-primary">UAE market (AED · 5% VAT)</h2>
          <span className="rounded-sm bg-gold-container px-sm py-[2px] text-label-sm text-on-gold-container">
            Editable
          </span>
        </div>
        <ul className="flex flex-col gap-md">
          {plans.map((p) => (
            <li key={p.code} className="flex items-center justify-between gap-md text-label-lg">
              <span>{label(p)}</span>
              {['GROWTH', 'TEAM'].includes(p.code) ? (
                <CurrencyInput
                  aria-label={`${p.name} AED price`}
                  prefix="AED"
                  value={aed[p.code]}
                  onChange={(e) => setAed({ ...aed, [p.code]: e.target.value.replace(/[^\d.]/g, '') })}
                  className="w-36"
                />
              ) : (
                <span className="font-mono">{p.code === 'ENTERPRISE' ? 'Custom' : 'AED 0'}</span>
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-md border-t border-outline pt-md text-label-lg">
          <span>Additional unlock (per unlock)</span>
          <CurrencyInput
            aria-label="Extra unlock AED price"
            prefix="AED"
            value={extra}
            onChange={(e) => setExtra(e.target.value.replace(/[^\d.]/g, ''))}
            className="w-36"
          />
        </div>
        <Button
          full
          loading={busy}
          onClick={async () => {
            setBusy(true)
            const r = await api('/api/admin/plans', {
              method: 'PATCH',
              json: {
                plans: Object.entries(aed).map(([code, v]) => ({
                  code,
                  priceAedMinor: Math.round(Number(v) * 100),
                })),
                extraUnlockAed: Math.round(Number(extra) * 100),
              },
            })
            setBusy(false)
            if (r.error) toast.show(r.error.message, { tone: 'error' })
            else toast.show('AED prices saved for new checkouts.')
          }}
        >
          Save AED prices
        </Button>
      </section>
      <section className={card}>
        <div className="flex items-center justify-between gap-md">
          <h2 className="font-headline text-title-lg text-primary">India market (INR · 18% GST)</h2>
          <span className="rounded-sm bg-surface-container px-sm py-[2px] text-label-sm text-text-secondary">
            Read-only
          </span>
        </div>
        <ul className="flex flex-col gap-sm">
          {plans.map((p) => (
            <li key={p.code} className="flex items-center justify-between gap-md text-label-lg">
              <span>{label(p)}</span>
              <span className="font-mono">
                {p.code === 'ENTERPRISE' ? 'Custom' : formatMoney(p.inr, 'INR')}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-md border-t border-outline pt-md text-label-lg">
          <span>Additional unlock (per unlock)</span>
          <span className="font-mono">{formatMoney(extraInr, 'INR')}</span>
        </div>
        <p className="text-body-sm text-text-secondary">
          INR prices follow the live pricing page and are fixed here.
        </p>
      </section>
    </div>
  )
}
