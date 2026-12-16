'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { api } from '@/lib/api'

export function CancelOrder({
  id,
  paid,
  transferPending,
}: {
  id: string
  paid: boolean
  transferPending: boolean
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="mt-lg border-t border-outline pt-md">
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Cancel this order
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Cancel this order?"
        description={
          paid
            ? 'Nobody has been added yet, so the full test payment is refunded.'
            : transferPending
              ? 'Your bank transfer is still being checked. If it arrives, it is returned in full.'
              : 'Nothing has been paid yet.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep it
            </Button>
            <Button
              variant="danger-solid"
              loading={busy}
              onClick={async () => {
                setBusy(true)
                const r = await api(`/api/select/${id}/cancel`, { method: 'POST' })
                if (!r.error) return window.location.reload()
                setBusy(false)
                setError(r.error.message)
              }}
            >
              Cancel order
            </Button>
          </>
        }
      >
        {error && (
          <p role="alert" className="text-body-sm text-danger">
            {error}
          </p>
        )}
      </Sheet>
    </div>
  )
}
