'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Select, Textarea } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

const REASONS = ['Pay too low', 'Location', 'Not the right role', 'Not looking now', 'Other']

export function CandidateRequest({
  matchId,
  company,
  companyId,
}: {
  matchId: string
  company: string
  companyId?: string
}) {
  const [accept, setAccept] = useState(false)
  const [decline, setDecline] = useState(false)
  const [reason, setReason] = useState(REASONS[0])
  const [block, setBlock] = useState(false)
  const [other, setOther] = useState('')
  const [report, setReport] = useState(false)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const respond = async (decision: 'ACCEPT' | 'DECLINE') => {
    setBusy(true)
    const r = await api(`/api/candidate/matches/${matchId}/respond`, {
      json: {
        decision,
        reason:
          decision === 'DECLINE'
            ? reason === 'Other' && other.trim()
              ? `Other: ${other.trim()}`
              : reason
            : undefined,
        block,
      },
    })
    if (!r.error && decision === 'DECLINE' && report && companyId)
      await api('/api/reports', {
        json: {
          targetType: 'COMPANY',
          targetId: companyId,
          reason: 'OTHER',
          details: `Reported while declining a match request${other.trim() ? `: ${other.trim()}` : '.'}`,
        },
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
        description={`Accepting opens a chat with ${company}. They have 48 hours to send the first message.`}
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
      >
        <div className="grid gap-md sm:grid-cols-2">
          <div>
            <p className="text-label-md font-semibold text-primary">{company} will see</p>
            <ul className="mt-xs list-disc pl-5 text-body-sm text-on-surface">
              <li>Your full name</li>
              <li>Email, phone and LinkedIn</li>
              <li>Your employers, expected pay and resume, if you added one</li>
            </ul>
          </div>
          <div>
            <p className="text-label-md font-semibold text-primary">Still private</p>
            <ul className="mt-xs list-disc pl-5 text-body-sm text-on-surface">
              <li>Scores you haven&apos;t chosen to show</li>
              <li>Every other company&apos;s requests</li>
            </ul>
          </div>
        </div>
        <p className="mt-md text-body-sm text-text-secondary">
          You can withdraw from the match later. Your details stay with {company} once shared.
        </p>
      </Sheet>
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
        {reason === 'Other' && (
          <Field label="Tell them more (optional)" counter={{ value: other.length, max: 150 }}>
            {(p) => (
              <Textarea
                {...p}
                rows={2}
                maxLength={150}
                value={other}
                onChange={(e) => setOther(e.target.value)}
              />
            )}
          </Field>
        )}
        <Checkbox
          label={`Block ${company}. They won't see your profile or contact you.`}
          checked={block}
          onChange={(e) => setBlock(e.target.checked)}
        />
        {companyId && (
          <Checkbox
            label="Report this company to the MIYO desk. Use this for fake jobs, pressure or anything inappropriate."
            checked={report}
            onChange={(e) => setReport(e.target.checked)}
          />
        )}
      </Sheet>
    </>
  )
}
