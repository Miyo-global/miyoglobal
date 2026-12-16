'use client'

import Link from 'next/link'
import { useState } from 'react'
import { VideoPlayer } from '@/components/domain/VideoPlayer'
import { Button } from '@/components/ui/Button'
import { Field, Textarea } from '@/components/ui/Field'
import { PayBandChip } from '@/components/ui/Chips'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext } from '@/components/ui/Toast'
import { Check } from '@/components/icons'
import { api } from '@/lib/api'
import { noticeLabel } from '@/lib/sample-people'
import type { ShortlistItem } from '@/server/services/select'

type Item = Extract<ShortlistItem, { available: true }>

export function ShortlistCard({
  item: e,
  watermark,
  canDecide,
  checked,
  booked,
}: {
  item: Item
  watermark: string
  canDecide: boolean
  checked: string | null
  booked: string | null
}) {
  const v = e.candidate
  const [open, setOpen] = useState<'INTERVIEW' | 'PASS' | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const decide = async (decision: 'INTERVIEW' | 'PASS') => {
    if (busy) return
    setBusy(true)
    setError(null)
    const r = await api<{ matchId: string | null }>(`/api/select/candidates/${e.id}/decide`, {
      json: { decision, reason: decision === 'PASS' ? reason : undefined },
    })
    if (r.error) {
      setBusy(false)
      return setError(r.error.message)
    }
    if (decision === 'INTERVIEW' && e.introduction) {
      flashNext(`You asked to interview ${v.displayName}. Offer times here; it is booked when one is picked.`)
      window.location.href = `/r/matches/${r.data!.matchId}`
      return
    }
    window.location.reload()
  }

  const outcome =
    e.decision === 'PASS' ? (
      <p className="text-body-sm text-text-secondary">You passed: {e.passReason}</p>
    ) : e.decision === 'INTERVIEW' ? (
      <p className="text-body-md text-on-surface">
        {
          {
            ASKED: `Interview requested. Waiting for ${v.firstName} to say yes.`,
            ACCEPTED: 'Interview requested. No time booked yet.',
            BOOKED: `Interview booked for ${booked}.`,
            HIRED: 'Hired.',
            ENDED: 'Interview requested. This conversation has ended.',
          }[e.match?.state ?? 'ACCEPTED']
        }{' '}
        {e.match && e.match.state !== 'ASKED' && (
          <Link href={`/r/matches/${e.match.id}`} className="text-primary underline">
            Open the conversation
          </Link>
        )}
      </p>
    ) : null

  return (
    <article
      data-testid="shortlist-card"
      aria-label={v.displayName}
      className="overflow-hidden rounded-lg border border-outline bg-surface-card"
    >
      <div className="grid md:grid-cols-[300px_1fr]">
        <div className="border-b-[3px] border-brand-gold md:border-b-0 md:border-r md:border-outline">
          <VideoPlayer
            src={v.pitch?.videoUrl ?? null}
            poster={v.pitch?.posterUrl}
            captionsVtt={v.pitch?.captionsVtt}
            durationSec={v.pitch?.durationSec}
            hasAudio={v.pitch?.hasAudio}
            sample={v.pitch?.sample}
            watermark={watermark}
            compact
            transcriptFallback={v.pitch?.transcript}
            onRetry={() => window.location.reload()}
            aspect="aspect-square w-full"
            className="rounded-none"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-lg p-lg sm:p-xl">
          <div>
            <h3 className="font-headline text-headline-lg-mobile text-primary sm:text-[30px] sm:leading-[36px]">
              {v.displayName}
            </h3>
            <p className="text-body-md text-on-surface">{v.title}</p>
            <p className="text-body-sm text-text-secondary">
              {v.city} · {v.years} years · {noticeLabel(v.noticeDays)}
            </p>
          </div>
          <p className="text-body-md text-on-surface">{e.whyPicked}</p>
          {e.evidence.length > 0 && (
            <div>
              <h4 className="text-label-lg text-on-surface">Against your must-haves</h4>
              <ul className="mt-xs divide-y divide-outline border-y border-outline">
                {e.evidence.map((x) => (
                  <li key={x.criterion} className="flex gap-sm py-sm text-body-sm">
                    <Check size={18} strokeWidth={2} className="mt-px shrink-0 text-success" aria-hidden />
                    <div>
                      <p className="font-semibold text-on-surface">{x.criterion}</p>
                      <p className="text-text-secondary">{x.evidence}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-xs text-body-sm text-text-secondary">
                From the desk&apos;s screening call. The details are what the candidate told us.
              </p>
            </div>
          )}
          <dl className="grid gap-md text-body-sm sm:grid-cols-2">
            <div>
              <dt className="text-text-secondary">Strong at</dt>
              <dd>
                <ul>
                  {e.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Ask them</dt>
              <dd>
                <ul>
                  {e.worthAsking.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Availability</dt>
              <dd>
                {e.availability} {checked && <span className="text-text-secondary">Checked {checked}.</span>}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Pay</dt>
              <dd className="mt-xs">
                <PayBandChip band={e.payBand} />
              </dd>
            </div>
          </dl>
          {outcome}
          {e.decision === 'PENDING' && canDecide && (
            <div className="mt-auto flex flex-wrap gap-md border-t border-outline pt-lg">
              <Button size="lg" onClick={() => setOpen('INTERVIEW')}>
                Interview
              </Button>
              <Button size="lg" variant="secondary" onClick={() => setOpen('PASS')}>
                Pass
              </Button>
            </div>
          )}
        </div>
      </div>
      <Sheet
        open={open === 'INTERVIEW'}
        onOpenChange={(o) => !o && !busy && setOpen(null)}
        title={`Interview ${v.displayName}?`}
        description={
          e.introduction
            ? `${v.firstName} already agreed. You get their full name and contact details, and can offer times. It is booked when they pick one.`
            : `${v.firstName} agreed to be shown, but wants to be asked before sharing contact details. They have 48 hours to say yes.`
        }
        footer={
          <>
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(null)}>
              Not yet
            </Button>
            <Button loading={busy} onClick={() => decide('INTERVIEW')}>
              Request interview
            </Button>
          </>
        }
      >
        <p className="text-body-sm text-text-secondary">Included in your fee. No unlock is used.</p>
        {error && (
          <p role="alert" className="mt-sm text-body-sm text-danger">
            {error}
          </p>
        )}
      </Sheet>
      <Sheet
        open={open === 'PASS'}
        onOpenChange={(o) => !o && !busy && setOpen(null)}
        title={`Pass on ${v.displayName}?`}
        description={`Tell the desk why, so the next person is closer. ${v.firstName} does not see this.`}
        footer={
          <>
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(null)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={() => decide('PASS')}>
              Pass
            </Button>
          </>
        }
      >
        <Field label="Reason" error={error}>
          {(p) => (
            <Textarea
              {...p}
              maxLength={300}
              value={reason}
              onChange={(x) => setReason(x.target.value)}
              rows={3}
            />
          )}
        </Field>
      </Sheet>
    </article>
  )
}
