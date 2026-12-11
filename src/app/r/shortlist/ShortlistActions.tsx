'use client'

import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function ShortlistActions({
  roleId,
  candidateId,
  canShare,
}: {
  roleId: string
  candidateId: string
  canShare: boolean
}) {
  const toast = useToast()
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        onClick={async () => {
          await api(`/api/deck/${roleId}/swipe`, { json: { candidateId, action: 'REMOVE' } })
          window.location.reload()
        }}
      >
        Remove
      </Button>
      {canShare && (
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            const r = await api<{ url: string }>(`/api/roles/${roleId}/share-links`, {
              json: { candidateId },
            })
            if (r.error) return toast.show(r.error.message, { tone: 'error' })
            await navigator.clipboard?.writeText(r.data!.url).catch(() => {})
            toast.show(`Share link copied. It expires in 7 days.`)
          }}
        >
          Share link
        </Button>
      )}
    </>
  )
}
