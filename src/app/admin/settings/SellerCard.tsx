'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Input, Textarea } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

type Seller = {
  sellerLegalName: string
  sellerAddress: string
  sellerTaxId: string
  sellerBankDetails: string
}

/** Seller and bank details printed on pilot invoices. Verified workspace only. */
export function SellerCard({ initial, approved: a0 }: { initial: Seller; approved: boolean }) {
  const [s, setS] = useState(initial)
  const [approved, setApproved] = useState(a0)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const set = (k: keyof Seller) => (e: { target: { value: string } }) => setS({ ...s, [k]: e.target.value })
  return (
    <Card>
      <h2 className="font-headline text-title-lg text-primary">Invoice seller details</h2>
      <p className="mt-xs text-body-sm text-text-secondary">
        Printed on pilot invoices. The business confirms the legal entity, tax registration and tax treatment;
        tick the box only after that.
      </p>
      <div className="mt-lg flex flex-col gap-md">
        <Field label="Legal name">
          {(p) => <Input {...p} value={s.sellerLegalName} onChange={set('sellerLegalName')} />}
        </Field>
        <Field label="Registered address">
          {(p) => <Textarea {...p} rows={2} value={s.sellerAddress} onChange={set('sellerAddress')} />}
        </Field>
        <Field label="GSTIN or TRN">
          {(p) => <Input {...p} value={s.sellerTaxId} onChange={set('sellerTaxId')} />}
        </Field>
        <Field label="Bank details for transfers">
          {(p) => (
            <Textarea {...p} rows={3} value={s.sellerBankDetails} onChange={set('sellerBankDetails')} />
          )}
        </Field>
        <Checkbox
          label="These details are confirmed by the business and may be printed on invoices"
          checked={approved}
          onChange={(e) => setApproved(e.target.checked)}
        />
        <Button
          loading={busy}
          onClick={async () => {
            setBusy(true)
            const r = await api('/api/admin/settings', {
              method: 'PATCH',
              json: { seller: s, sellerApproved: approved },
            })
            setBusy(false)
            if (r.error) return toast.show(r.error.message, { tone: 'error' })
            toast.show('Seller details saved.')
          }}
        >
          Save seller details
        </Button>
      </div>
    </Card>
  )
}
