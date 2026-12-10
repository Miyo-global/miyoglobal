'use client'

import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'

export function MarkAllRead() {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await api('/api/notifications', { method: 'POST' })
        window.location.reload()
      }}
    >
      Mark all as read
    </Button>
  )
}
