'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function DecidePanel({
  caseId,
  companyId,
  computed,
  status,
  live = false,
}: {
  caseId: string
  companyId: string
  computed: string
  status: string
  /** Verified workspace: manual review only, with a recorded evidence reference. */
  live?: boolean
}) {
  const [evidenceRef, setEvidenceRef] = useState('')
  const [tier, setTier] = useState(computed === 'NONE' ? 'BASIC' : computed)
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('Registry details do not match')
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const toast = useToast()
  const go = async (url: string, json: unknown, key: string, done: string) => {
    setBusy(key)
    setErr(null)
    const r = await api(url, { json })
    setBusy(null)
    if (r.error) return setErr(r.error.message)
    toast.show(done)
    setTimeout(() => location.reload(), 500)
  }
  return (
    <Card className="min-w-0">
      <h2 className="font-heading text-title-lg text-primary">Verification decision</h2>
      <p className="mt-xs text-body-sm text-text-secondary">
        {live
          ? 'Decide by hand from the documents and registry. Every decision is kept in the audit log.'
          : 'Sample case. Every decision is kept in the audit log.'}
      </p>
      {err && (
        <p role="alert" className="mt-sm text-body-sm text-danger">
          {err}
        </p>
      )}
      <div className="mt-lg flex flex-col gap-md">
        {live && status === 'PENDING' && (
          <Button
            variant="secondary"
            full
            loading={busy === 's'}
            onClick={() =>
              go(
                `/api/admin/verification/${caseId}/decide`,
                { action: 'START_REVIEW' },
                's',
                'You are reviewing this case.',
              )
            }
          >
            Start review
          </Button>
        )}
        {live && (
          <Field
            label="Evidence reference"
            helper="Required to approve. Where you saw the proof: registry search id, document name, call date. Never paste the document."
          >
            {(p) => <Input {...p} value={evidenceRef} onChange={(e) => setEvidenceRef(e.target.value)} />}
          </Field>
        )}
        <Field label="Approve as">
          {(p) => (
            <Select {...p} value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="BASIC">Basic</option>
              <option value="VERIFIED">Verified</option>
              <option value="TRUSTED">Trusted</option>
            </Select>
          )}
        </Field>
        <Button
          size="lg"
          full
          loading={busy === 'a'}
          onClick={() =>
            go(
              `/api/admin/verification/${caseId}/decide`,
              { action: 'APPROVE', tier, evidenceRef },
              'a',
              'Company approved.',
            )
          }
        >
          Approve as {tier[0] + tier.slice(1).toLowerCase()}
        </Button>
        <hr className="border-outline" />
        <Field label="Message to the company" helper="Required to request information or reject.">
          {(p) => <Textarea {...p} value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />}
        </Field>
        <Button
          variant="secondary"
          full
          loading={busy === 'i'}
          onClick={() =>
            go(
              `/api/admin/verification/${caseId}/decide`,
              { action: 'REQUEST_INFO', message },
              'i',
              'Information requested.',
            )
          }
        >
          Request info
        </Button>
        <hr className="border-outline" />
        <Field label="Rejection reason">
          {(p) => (
            <Select {...p} value={reason} onChange={(e) => setReason(e.target.value)}>
              <option>Registry details do not match</option>
              <option>Company is struck off or inactive</option>
              <option>Recruitment agency posing as employer</option>
              <option>Reported by candidates</option>
              <option>Other</option>
            </Select>
          )}
        </Field>
        <Button
          variant="danger"
          full
          loading={busy === 'r'}
          onClick={() =>
            go(
              `/api/admin/verification/${caseId}/decide`,
              { action: 'REJECT', message: message ? `${reason}. ${message}` : reason, evidenceRef },
              'r',
              'Company rejected.',
            )
          }
        >
          Reject
        </Button>
        {(!live || status !== 'REJECTED') && <hr className="border-outline" />}
        {!live && (
          <Button
            variant="ghost"
            full
            loading={busy === 'x'}
            onClick={() => go(`/api/admin/verification/${caseId}/rerun`, {}, 'x', 'Checks re-run.')}
          >
            Re-run checks
          </Button>
        )}
        {status !== 'REJECTED' && (
          <Button
            variant="ghost"
            full
            loading={busy === 'v'}
            onClick={() =>
              go(
                `/api/admin/companies/${companyId}/revoke`,
                { reason: message || reason },
                'v',
                'Verification revoked.',
              )
            }
          >
            {live ? 'Suspend company' : 'Revoke verification'}
          </Button>
        )}
      </div>
    </Card>
  )
}
