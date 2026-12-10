'use client'

import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'

export function RevokeLink({ id }: { id: string }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await api(`/api/share-links/${id}`, { method: 'DELETE' })
        window.location.reload()
      }}
    >
      Turn off
    </Button>
  )
}
