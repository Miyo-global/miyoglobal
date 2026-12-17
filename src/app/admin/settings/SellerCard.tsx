'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Input, Textarea } from '@/components/ui/Field'
import { Card, Section } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

type Seller = {
  sellerLegalName: string
  sellerAddress: string
  sellerTaxId: string
  sellerBankDetails: string
}

const LABELS: Record<keyof Seller, string> = {
  sellerLegalName: 'Legal name',
  sellerAddress: 'Registered address',
  sellerTaxId: 'GSTIN or TRN',
  sellerBankDetails: 'Bank details for transfers',
}

/** Seller and bank details printed on pilot invoices. Verified workspace only. */
export function SellerCard({ initial, approved: a0 }: { initial: Seller; approved: boolean }) {
  const [saved, setSaved] = useState({ s: initial, approved: a0 })
  const [s, setS] = useState(initial)
  const [approved, setApproved] = useState(a0)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const set = (k: keyof Seller) => (e: { target: { value: string } }) => setS({ ...s, [k]: e.target.value })
  const changed = [
    ...(Object.keys(LABELS) as (keyof Seller)[]).filter((k) => s[k] !== saved.s[k]).map((k) => LABELS[k]),
    ...(approved !== saved.approved ? [approved ? 'Confirmed for invoices' : 'Confirmation removed'] : []),
  ]
  return (
    <Section
      title="Company seller details"
      description="Printed on pilot invoices. The business confirms the legal entity, tax registration and tax treatment; tick the box only after that."
      actions={
        <StatusChip tone={saved.approved ? 'success' : 'warning'}>
          {saved.approved ? 'Confirmed' : 'Not confirmed'}
        </StatusChip>
      }
    >
      <Card>
        <div className="grid gap-md md:grid-cols-2">
          <Field label="Legal name">
            {(p) => <Input {...p} value={s.sellerLegalName} onChange={set('sellerLegalName')} />}
          </Field>
          <Field label="GSTIN or TRN">
            {(p) => <Input {...p} value={s.sellerTaxId} onChange={set('sellerTaxId')} />}
          </Field>
          <Field label="Registered address">
            {(p) => <Textarea {...p} rows={3} value={s.sellerAddress} onChange={set('sellerAddress')} />}
          </Field>
          <Field label="Bank details for transfers">
            {(p) => (
              <Textarea {...p} rows={3} value={s.sellerBankDetails} onChange={set('sellerBankDetails')} />
            )}
          </Field>
        </div>
        <div className="mt-md">
          <Checkbox
            label="These details are confirmed by the business and may be printed on invoices"
            checked={approved}
            onChange={(e) => setApproved(e.target.checked)}
          />
        </div>
        <div className="mt-lg flex flex-col gap-md border-t border-outline pt-md sm:flex-row sm:items-center sm:justify-between">
          <p className="text-body-sm text-text-secondary">
            {changed.length ? `Pending changes: ${changed.join(', ')}.` : 'No pending changes.'}
          </p>
          <Button
            loading={busy}
            disabled={!changed.length}
            onClick={async () => {
              setBusy(true)
              const r = await api('/api/admin/settings', {
                method: 'PATCH',
                json: { seller: s, sellerApproved: approved },
              })
              setBusy(false)
              if (r.error) return toast.show(r.error.message, { tone: 'error' })
              setSaved({ s, approved })
              toast.show('Seller details saved.')
            }}
          >
            Save seller details
          </Button>
        </div>
      </Card>
    </Section>
  )
}
