'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'

export function TakeBack({ roleId }: { roleId: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div>
      <Button
        variant="secondary"
        size="sm"
        loading={busy}
        onClick={async () => {
          setBusy(true)
          const r = await api('/api/candidate/role-deck/swipe', { method: 'DELETE', json: { roleId } })
          if (!r.error) return window.location.reload()
          setBusy(false)
          setError(r.error.message)
        }}
      >
        Not interested any more
      </Button>
      {error && (
        <p role="alert" className="mt-xs text-body-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
