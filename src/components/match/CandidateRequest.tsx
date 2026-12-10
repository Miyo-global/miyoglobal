'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Select } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

const REASONS = ['Pay too low', 'Location', 'Not the right role', 'Not looking now', 'Other']

export function CandidateRequest({ matchId, company }: { matchId: string; company: string }) {
  const [accept, setAccept] = useState(false)
  const [decline, setDecline] = useState(false)
  const [reason, setReason] = useState(REASONS[0])
  const [block, setBlock] = useState(false)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const respond = async (decision: 'ACCEPT' | 'DECLINE') => {
    setBusy(true)
    const r = await api(`/api/candidate/matches/${matchId}/respond`, {
      json: { decision, reason: decision === 'DECLINE' ? reason : undefined, block },
    })
    setBusy(false)
    if (r.error) {
      setAccept(false)
      setDecline(false)
      return toast.show(r.error.message, { tone: 'error' })
    }
    flashNext(
      decision === 'ACCEPT'
        ? `You accepted. ${company} can now see your name and contact details.`
        : `Declined. ${company} won't see your contact details.`,
    )
    window.location.reload()
  }
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="accent" size="lg" full onClick={() => setAccept(true)}>
          Accept and share my details
        </Button>
        <Button variant="secondary" size="lg" full onClick={() => setDecline(true)}>
          Decline
        </Button>
      </div>
      <Sheet
        open={accept}
        onOpenChange={setAccept}
        title="Accept this match?"
        description={`${company} will see your full name, email, phone and LinkedIn.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAccept(false)}>
              Not yet
            </Button>
            <Button variant="accent" loading={busy} onClick={() => respond('ACCEPT')}>
              Accept match
            </Button>
          </>
        }
      />
      <Sheet
        open={decline}
        onOpenChange={setDecline}
        title="Decline this request?"
        description={`${company} sees your reason. Your details stay private.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDecline(false)}>
              Cancel
            </Button>
            <Button variant="danger-solid" loading={busy} onClick={() => respond('DECLINE')}>
              Decline
            </Button>
          </>
        }
      >
        <Field label="Reason (optional)">
          {(p) => (
            <Select {...p} value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          )}
        </Field>
        <Checkbox
          label={`Block ${company}. They won't see your profile or contact you.`}
          checked={block}
          onChange={(e) => setBlock(e.target.checked)}
        />
      </Sheet>
    </>
  )
}
