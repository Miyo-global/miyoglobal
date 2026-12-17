'use client'

import { useState } from 'react'
import { Ellipsis } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Select, Textarea } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function ThreadMenu({
  matchId,
  side,
  targetId,
  targetType,
  canWithdraw,
  labelled = false,
}: {
  matchId: string
  side: 'CANDIDATE' | 'COMPANY' | 'DESK'
  targetId: string
  targetType: 'COMPANY' | 'CANDIDATE'
  canWithdraw: boolean
  /** Shows the words next to the dots, for screens where report and withdraw must be easy to find. */
  labelled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [report, setReport] = useState(false)
  const [withdraw, setWithdraw] = useState(false)
  const [reason, setReason] = useState('SPAM')
  const [details, setDetails] = useState('')
  const [block, setBlock] = useState(false)
  const toast = useToast()
  return (
    <div className="relative">
      <Button
        variant={labelled ? 'secondary' : 'ghost'}
        size="sm"
        aria-label={labelled ? undefined : 'More actions'}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Ellipsis size={18} strokeWidth={1.8} aria-hidden />
        {labelled && 'More actions'}
      </Button>
      {open && (
        <div
          className="absolute right-0 z-30 mt-1 w-56 rounded-lg border border-outline bg-surface-card py-1 shadow-3"
          role="menu"
        >
          <button
            role="menuitem"
            className="block h-11 w-full px-lg text-left text-label-md text-on-surface hover:bg-surface-container"
            onClick={() => (setOpen(false), setReport(true))}
          >
            Report
          </button>
          {side === 'CANDIDATE' && canWithdraw && (
            <button
              role="menuitem"
              className="block h-11 w-full px-lg text-left text-label-md text-danger hover:bg-danger-container"
              onClick={() => (setOpen(false), setWithdraw(true))}
            >
              Withdraw from this role
            </button>
          )}
        </div>
      )}
      <Sheet
        open={report}
        onOpenChange={setReport}
        title="Report"
        description="The MIYO desk reads every report within one working day."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReport(false)}>
              Cancel
            </Button>
            <Button
              variant="danger-solid"
              onClick={async () => {
                const r = await api('/api/reports', {
                  json: { targetType, targetId, reason, details, alsoBlock: block },
                })
                if (r.error) return toast.show(r.error.message, { tone: 'error' })
                setReport(false)
                toast.show('Report sent to the MIYO desk.')
              }}
            >
              Send report
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Reason">
            {(p) => (
              <Select {...p} value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="SPAM">Spam</option>
                {targetType === 'COMPANY' && <option value="FAKE_COMPANY">Fake or misleading company</option>}
                <option value="INAPPROPRIATE">Inappropriate</option>
                <option value="OTHER">Other</option>
              </Select>
            )}
          </Field>
          <Field label="Details">
            {(p) => <Textarea {...p} value={details} onChange={(e) => setDetails(e.target.value)} rows={3} />}
          </Field>
          {side === 'CANDIDATE' && (
            <Checkbox
              label="Also block this company"
              checked={block}
              onChange={(e) => setBlock(e.target.checked)}
            />
          )}
        </div>
      </Sheet>
      <Sheet
        open={withdraw}
        onOpenChange={setWithdraw}
        title="Withdraw from this role?"
        description="The chat becomes read-only for both sides. Your profile stays live for other companies."
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdraw(false)}>
              Stay
            </Button>
            <Button
              variant="danger-solid"
              onClick={async () => {
                const r = await api(`/api/matches/${matchId}/withdraw`, { json: {} })
                if (r.error) return toast.show(r.error.message, { tone: 'error' })
                flashNext('You withdrew from this role.')
                window.location.reload()
              }}
            >
              Withdraw
            </Button>
          </>
        }
      />
    </div>
  )
}
