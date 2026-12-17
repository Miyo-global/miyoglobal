'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function WithdrawRequest({ id, name, role }: { id: string; name: string; role: string }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <>
      <Button size="sm" variant="danger" onClick={() => setOpen(true)}>
        Withdraw
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={`Withdraw the request to ${name}?`}
        description={`${name} is told the request for ${role} was withdrawn. The unlock you spent is not refunded.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep request
            </Button>
            <Button
              variant="danger-solid"
              loading={busy}
              onClick={async () => {
                setBusy(true)
                const r = await api(`/api/matches/${id}`, { method: 'DELETE' })
                setBusy(false)
                if (r.error) return toast.show(r.error.message, { tone: 'error' })
                flashNext('Request withdrawn.')
                window.location.reload()
              }}
            >
              Withdraw request
            </Button>
          </>
        }
      />
    </>
  )
}
