'use client'

import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'

export function AssignButton({ id }: { id: string }) {
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={async () => {
        await api(`/api/admin/select/${id}/assign`, { method: 'POST' })
        window.location.reload()
      }}
    >
      Assign to me
    </Button>
  )
}
