'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function RevokeLink({ id, name }: { id: string; name?: string }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        Turn off
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Turn off this share link?"
        description={`${name ? `The link for ${name}` : 'The link'} stops working straight away. Anyone who opens it sees that it was turned off. You can create a new one later.`}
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
                const r = await api(`/api/share-links/${id}`, { method: 'DELETE' })
                setBusy(false)
                if (r.error) return toast.show(r.error.message, { tone: 'error' })
                flashNext('Share link turned off.')
                window.location.reload()
              }}
            >
              Turn off link
            </Button>
          </>
        }
      />
    </>
  )
}
