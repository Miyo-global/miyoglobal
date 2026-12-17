'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { ShareLinkButton } from '@/components/recruiter/ShareLinkButton'
import { api } from '@/lib/api'

export function ShortlistActions({
  roleId,
  candidateId,
  candidateName,
  canShare,
}: {
  roleId: string
  candidateId: string
  candidateName: string
  canShare: boolean
}) {
  const toast = useToast()
  const ref = useRef<HTMLSpanElement>(null)
  const [busy, setBusy] = useState(false)
  const row = () => ref.current?.closest('[data-row]') as HTMLElement | null
  return (
    <>
      <span ref={ref} className="hidden" />
      <Button
        size="sm"
        variant="ghost"
        loading={busy}
        aria-label={`Remove ${candidateName} from the shortlist`}
        onClick={async () => {
          setBusy(true)
          const r = await api(`/api/deck/${roleId}/swipe`, { json: { candidateId, action: 'REMOVE' } })
          setBusy(false)
          if (r.error) return toast.show(r.error.message, { tone: 'error' })
          const tr = row()
          if (tr) tr.style.display = 'none'
          toast.show(`${candidateName} removed from the shortlist.`, {
            ms: 10_000,
            action: {
              label: 'Undo',
              onClick: async () => {
                const u = await api(`/api/deck/${roleId}/swipe`, {
                  json: { candidateId, action: 'SHORTLIST' },
                })
                if (u.error) return toast.show(u.error.message, { tone: 'error' })
                if (tr) tr.style.display = ''
                toast.show(`${candidateName} is back on the shortlist.`)
              },
            },
          })
        }}
      >
        Remove
      </Button>
      {canShare && (
        <ShareLinkButton roleId={roleId} candidateId={candidateId} candidateName={candidateName} />
      )}
    </>
  )
}
