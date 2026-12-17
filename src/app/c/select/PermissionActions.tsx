'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { api } from '@/lib/api'

export function PermissionActions({
  id,
  can,
  needsFirst,
  kind,
  company,
}: {
  id: string
  can: 'answer' | 'withdraw' | null
  needsFirst: boolean
  kind: 'SHORTLIST' | 'INTRODUCTION'
  company: string
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  if (!can) return null
  const send = async (answer: 'GRANT' | 'DECLINE' | 'WITHDRAW') => {
    setBusy(answer)
    setError(null)
    const r = await api(`/api/candidate/permissions/${id}`, { json: { answer } })
    if (!r.error) return window.location.reload()
    setBusy(null)
    setOpen(false)
    setError(r.error.message)
  }
  return (
    <div className="pt-xs">
      {error && (
        <p role="alert" className="mb-sm text-body-sm text-danger">
          {error}
        </p>
      )}
      {can === 'answer' ? (
        <div className="flex flex-wrap gap-sm">
          <Button
            loading={busy === 'GRANT'}
            disabledReason={needsFirst ? 'Answer the shortlist question first.' : null}
            onClick={() => send('GRANT')}
          >
            Yes, that is fine
          </Button>
          <Button variant="secondary" loading={busy === 'DECLINE'} onClick={() => send('DECLINE')}>
            No
          </Button>
        </div>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Withdraw
        </Button>
      )}
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Withdraw your permission?"
        description={
          kind === 'SHORTLIST'
            ? `${company} stops seeing your card and your contact details at once. Any interview for this role is cancelled. They may remember or have saved what they already saw.`
            : `${company} stops seeing your contact details at once, and any interview for this role is cancelled. You stay on the shortlist. They may have saved what they already saw.`
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep it
            </Button>
            <Button variant="danger-solid" loading={busy === 'WITHDRAW'} onClick={() => send('WITHDRAW')}>
              Withdraw
            </Button>
          </>
        }
      />
    </div>
  )
}
