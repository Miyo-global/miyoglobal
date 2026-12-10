'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function ActionButton({
  url,
  json,
  label,
  variant = 'accent',
  done,
  full,
  method,
  redirectTo,
}: {
  url: string
  json?: unknown
  label: string
  variant?: 'accent' | 'primary' | 'secondary' | 'ghost' | 'danger'
  done?: string
  full?: boolean
  method?: string
  redirectTo?: string
}) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <Button
      variant={variant}
      full={full}
      loading={busy}
      onClick={async () => {
        setBusy(true)
        const r = await api(url, { method: method ?? 'POST', json: json ?? {} })
        setBusy(false)
        if (r.error) return toast.show(r.error.message, { tone: 'error' })
        if (done) sessionStorage.setItem('miyo_flash', done)
        if (redirectTo) window.location.href = redirectTo
        else window.location.reload()
      }}
    >
      {label}
    </Button>
  )
}
