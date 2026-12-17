'use client'

import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'

export function AssignButton({ id, primary }: { id: string; primary?: boolean }) {
  return (
    <Button
      size="sm"
      variant={primary ? 'primary' : 'ghost'}
      className="min-h-[44px]"
      onClick={async () => {
        await api(`/api/admin/select/${id}/assign`, { method: 'POST' })
        window.location.reload()
      }}
    >
      Assign to me
    </Button>
  )
}
