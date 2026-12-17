'use client'

import { useState } from 'react'
import { CircleCheck, CircleX } from '@/components/icons'
import { VideoPlayer } from '@/components/domain/VideoPlayer'
import { Button } from '@/components/ui/Button'
import { Field, Textarea } from '@/components/ui/Field'
import { cn } from '@/lib/cn'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import type { PitchView } from '@/lib/views'

export function PitchReview({
  id,
  name,
  title,
  submitted,
  pitch,
  checks,
  version,
}: {
  id: string
  name: string
  title: string
  submitted: string
  pitch: PitchView
  checks: Record<string, boolean>
  version: number
}) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const toast = useToast()
  const decide = async (decision: string) => {
    setBusy(decision)
    setErr(null)
    const r = await api(`/api/admin/pitches/${id}/review`, { json: { decision, note } })
    setBusy(null)
    if (r.error) return setErr(r.error.message)
    toast.show(decision === 'APPROVED' ? `${name}'s pitch approved.` : 'Sent back to the candidate.')
    setTimeout(() => location.reload(), 600)
  }
  const checkList: [string, boolean][] = [
    ['Length within 60s', checks.lengthOk],
    ['Clear audio', checks.audioOk],
    ['Face visible', checks.faceDetected],
    ['No flagged words', !checks.profanity],
  ]
  return (
    <section className="flex min-w-0 flex-col gap-lg rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
      <header className="flex flex-wrap items-start justify-between gap-md">
        <div className="min-w-0">
          <h2 className="font-heading text-h2 text-primary">{name}</h2>
          <p className="text-body-sm text-text-secondary">{title}</p>
          <p className="text-body-sm text-text-secondary">Submitted {submitted}</p>
        </div>
        <span className="tabular shrink-0 rounded-full bg-surface-container px-[10px] py-[4px] text-label-sm font-semibold text-on-surface">
          Version {version} · {pitch.durationSec}s
        </span>
      </header>
      <div className="grid min-w-0 gap-lg md:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[240px] overflow-hidden rounded-2xl bg-deep-navy">
          <VideoPlayer
            src={pitch.videoUrl}
            poster={pitch.posterUrl}
            captionsVtt={pitch.captionsVtt}
            durationSec={pitch.durationSec}
            watermark="MIYO desk review"
            transcriptFallback={pitch.transcript}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-lg">
          <div>
            <h3 className="text-label-md font-semibold text-text-secondary">Quality checks</h3>
            <ul className="mt-sm grid gap-sm sm:grid-cols-2">
              {checkList.map(([l, ok]) => (
                <li
                  key={l}
                  className={cn(
                    'flex items-center gap-sm rounded-lg px-md py-sm text-label-md',
                    ok
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-danger-container text-on-danger-container',
                  )}
                >
                  {ok ? (
                    <CircleCheck size={16} strokeWidth={1.75} className="shrink-0" aria-hidden />
                  ) : (
                    <CircleX size={16} strokeWidth={1.75} className="shrink-0" aria-hidden />
                  )}
                  <span className="min-w-0">
                    {l}
                    <span className="sr-only">{ok ? ': passed' : ': needs a look'}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <h3 className="text-label-md font-semibold text-text-secondary">Transcript, as captioned</h3>
            <p className="mt-sm max-h-[260px] overflow-y-auto whitespace-pre-line break-words rounded-lg bg-surface px-md py-sm text-body-md text-on-surface">
              {pitch.transcript || 'No transcript.'}
            </p>
            <p className="mt-xs text-label-sm text-text-secondary">
              Listen for spoken phone numbers, emails or employer names. They must not reach company decks.
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-md border-t border-outline pt-lg">
        <Field
          label="Note to the candidate"
          helper="Required for a retake or a rejection. Say exactly what to fix."
          error={err}
        >
          {(p) => (
            <Textarea
              {...p}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder='e.g. "Audio drops at 0:41. Please record prompt 2 again."'
            />
          )}
        </Field>
        <div className="flex flex-wrap items-center justify-end gap-sm">
          <Button variant="danger" loading={busy === 'REJECTED'} onClick={() => decide('REJECTED')}>
            Reject pitch
          </Button>
          <Button
            variant="secondary"
            loading={busy === 'CHANGES_REQUESTED'}
            onClick={() => decide('CHANGES_REQUESTED')}
          >
            Request changes
          </Button>
          <Button loading={busy === 'APPROVED'} onClick={() => decide('APPROVED')}>
            Approve &amp; publish
          </Button>
        </div>
      </div>
    </section>
  )
}
