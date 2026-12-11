'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { CurrencyInput } from '@/components/ui/Field'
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
  return (
    <div className="space-y-4">
      <Table label="Plans">
        <thead>
          <tr>
            <Th>Plan</Th>
            <Th num>INR / month</Th>
            <Th>AED / month</Th>
            <Th num>Unlocks</Th>
            <Th num>Open roles</Th>
            <Th num>Seats</Th>
          </tr>
        </thead>
        <tbody>
          {plans.map((p) => (
            <Tr key={p.code}>
              <Td>{p.name}</Td>
              <Td num>{p.code === 'ENTERPRISE' ? 'Custom' : formatMoney(p.inr, 'INR')}</Td>
              <Td>
                {['GROWTH', 'TEAM'].includes(p.code) ? (
                  <CurrencyInput
                    aria-label={`${p.name} AED price`}
                    prefix="AED"
                    value={aed[p.code]}
                    onChange={(e) => setAed({ ...aed, [p.code]: e.target.value.replace(/[^\d.]/g, '') })}
                    className="w-40"
                  />
                ) : (
                  <span className="font-mono">{p.code === 'ENTERPRISE' ? 'Custom' : 'AED 0'}</span>
                )}
              </Td>
              <Td num>{p.unlocks === -1 ? 'Custom' : p.unlocks}</Td>
              <Td num>{p.roles === -1 ? 'Unlimited' : p.roles}</Td>
              <Td num>{p.seats === -1 ? 'Unlimited' : p.seats}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
      <div className="flex flex-wrap items-end gap-3">
        <p className="text-body-sm text-on-surface">
          Extra unlock: <span className="font-mono">{formatMoney(extraInr, 'INR')}</span> (fixed) ·
        </p>
        <CurrencyInput
          aria-label="Extra unlock AED price"
          prefix="AED"
          value={extra}
          onChange={(e) => setExtra(e.target.value.replace(/[^\d.]/g, ''))}
          className="w-36"
        />
        <Button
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
      </div>
    </div>
  )
}
