'use client'

import Link from 'next/link'
import { useState } from 'react'
import { VideoPlayer } from '@/components/domain/VideoPlayer'
import { Button } from '@/components/ui/Button'
import { Field, Textarea } from '@/components/ui/Field'
import { PayBandChip, StatusChip } from '@/components/ui/Chips'
import { Monogram } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext } from '@/components/ui/Toast'
import { Check, ChevronDown, Play } from '@/components/icons'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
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
  const [playing, setPlaying] = useState(false)
  const [more, setMore] = useState(false)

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

  const state = e.match?.state ?? 'ACCEPTED'
  const chip =
    e.decision === 'PASS' ? (
      <StatusChip>Passed</StatusChip>
    ) : e.decision === 'INTERVIEW' ? (
      <StatusChip tone={state === 'BOOKED' || state === 'HIRED' ? 'success' : 'info'}>
        {state === 'BOOKED' ? 'Interview booked' : state === 'HIRED' ? 'Hired' : 'Interview requested'}
      </StatusChip>
    ) : null

  const outcome =
    e.decision === 'PASS' ? (
      <p className="text-body-sm text-text-secondary">You passed: {e.passReason}</p>
    ) : e.decision === 'INTERVIEW' ? (
      <div className="flex flex-wrap items-center justify-between gap-sm rounded-lg bg-surface px-md py-sm">
        <p className="text-body-sm text-on-surface">
          {
            {
              ASKED: `Interview requested. Waiting for ${v.firstName} to say yes.`,
              ACCEPTED: 'Interview requested. No time booked yet.',
              BOOKED: `Interview booked for ${booked}.`,
              HIRED: 'Hired.',
              ENDED: 'Interview requested. This conversation has ended.',
            }[state]
          }
        </p>
        {e.match && e.match.state !== 'ASKED' && (
          <Link
            href={`/r/matches/${e.match.id}`}
            className="inline-flex min-h-[44px] items-center text-label-md font-semibold text-primary hover:text-navy-700"
          >
            Open the conversation
          </Link>
        )}
      </div>
    ) : null

  return (
    <article
      data-testid="shortlist-card"
      aria-label={v.displayName}
      className="flex flex-col gap-lg rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]"
    >
      <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-x-md gap-y-md sm:grid-cols-[64px_minmax(0,1fr)_auto] sm:gap-x-lg">
        <div className="size-12 overflow-hidden rounded-[14px] bg-surface-container sm:size-16 sm:rounded-2xl">
          {v.pitch?.posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed link from the server
            <img src={v.pitch.posterUrl} alt="" draggable={false} className="size-full object-cover" />
          ) : (
            <Monogram
              text={v.initial || v.displayName.charAt(0)}
              size={64}
              className="size-full rounded-none"
            />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="font-heading text-title-lg text-primary">{v.displayName}</h3>
          <p className="text-body-sm text-text-secondary">
            {v.title} · {v.city} · {v.years} years
          </p>
        </div>
        <div className="col-span-2 flex flex-wrap items-center gap-sm sm:col-span-1 sm:justify-end">
          {chip}
          {e.decision === 'PENDING' && canDecide && (
            <>
              <Button variant="secondary" onClick={() => setOpen('PASS')}>
                Pass
              </Button>
              <Button onClick={() => setOpen('INTERVIEW')}>Interview</Button>
            </>
          )}
        </div>
      </div>

      <p className="max-w-prose text-body-md text-on-surface">{e.whyPicked}</p>

      {e.evidence.length > 0 && (
        <div>
          <h4 className="text-label-md text-text-secondary">Against your must-haves</h4>
          <ul className="mt-xs divide-y divide-outline">
            {e.evidence.map((x) => (
              <li key={x.criterion} className="flex gap-sm py-sm text-body-sm">
                <Check size={18} strokeWidth={2.2} className="mt-[2px] shrink-0 text-success" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold text-on-surface">{x.criterion}</p>
                  <p className="text-text-secondary">{x.evidence}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-xs text-label-sm text-text-secondary">
            From the desk&apos;s screening call. The details are what the candidate told us.
          </p>
        </div>
      )}

      {playing && (
        <div className="max-w-[360px]">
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
          />
        </div>
      )}

      {more && (
        <dl
          id={`more-${e.id}`}
          className="grid gap-md rounded-lg bg-surface p-md text-body-sm sm:grid-cols-2"
        >
          <div>
            <dt className="text-label-sm text-text-secondary">Strong at</dt>
            <dd>
              <ul>
                {e.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt className="text-label-sm text-text-secondary">Ask them</dt>
            <dd>
              <ul>
                {e.worthAsking.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt className="text-label-sm text-text-secondary">Availability</dt>
            <dd>
              {e.availability} {checked && <span className="text-text-secondary">Checked {checked}.</span>}
            </dd>
          </div>
        </dl>
      )}

      {outcome}

      <div className="flex flex-wrap items-center gap-x-md gap-y-xs border-t border-outline pt-md">
        {v.pitch && (
          <Button variant="ghost" size="sm" aria-expanded={playing} onClick={() => setPlaying(!playing)}>
            <Play size={16} strokeWidth={2} aria-hidden /> {playing ? 'Hide pitch' : 'Play pitch'}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={more}
          aria-controls={`more-${e.id}`}
          onClick={() => setMore(!more)}
        >
          <ChevronDown
            size={16}
            strokeWidth={2}
            aria-hidden
            className={cn('transition-transform', more && 'rotate-180')}
          />
          {more ? 'Fewer details' : 'Strengths and questions'}
        </Button>
        <span className="ml-auto flex flex-wrap items-center gap-sm text-label-sm text-text-secondary">
          {noticeLabel(v.noticeDays)}
          <PayBandChip band={e.payBand} />
        </span>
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
