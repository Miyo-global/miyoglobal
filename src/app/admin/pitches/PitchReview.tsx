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
    <section className="flex flex-col gap-lg rounded-md border border-outline bg-surface-card p-xl">
      <header className="flex items-start justify-between gap-md border-b border-outline pb-lg">
        <div>
          <h2 className="font-headline text-headline-md text-primary">{name}</h2>
          <p className="text-body-sm text-text-secondary">{title}</p>
          <p className="text-body-sm text-text-secondary">Submitted {submitted}</p>
        </div>
        <span className="shrink-0 rounded-sm border border-outline bg-surface-container px-sm py-xs font-mono text-mono-sm text-on-surface">
          Version {version} · {pitch.durationSec}s
        </span>
      </header>
      <div className="flex justify-center rounded-md bg-deep-navy py-lg">
        <div className="w-full max-w-[220px]">
          <VideoPlayer
            src={pitch.videoUrl}
            poster={pitch.posterUrl}
            captionsVtt={pitch.captionsVtt}
            durationSec={pitch.durationSec}
            watermark="MIYO desk review"
            transcriptFallback={pitch.transcript}
          />
        </div>
      </div>
      <ul className="grid gap-md sm:grid-cols-2 xl:grid-cols-4">
        {checkList.map(([l, ok]) => (
          <li
            key={l}
            className={cn(
              'flex items-center gap-sm rounded px-md py-sm text-label-md',
              ok
                ? 'bg-success-container text-on-success-container'
                : 'bg-danger-container text-on-danger-container',
            )}
          >
            {ok ? (
              <CircleCheck size={16} strokeWidth={1.75} className="shrink-0" />
            ) : (
              <CircleX size={16} strokeWidth={1.75} className="shrink-0" />
            )}
            {l}
          </li>
        ))}
      </ul>
      <div className="rounded border border-outline bg-surface p-lg">
        <p className="text-label-md text-text-secondary">Auto-generated transcript</p>
        <p className="mt-xs text-body-sm text-on-surface">{pitch.transcript}</p>
      </div>
      <div className="border-t border-outline pt-lg">
        <Field label="Note to the candidate" helper="Required for a retake or a rejection." error={err}>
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
      </div>
      <div className="flex flex-wrap justify-end gap-md">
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
    </section>
  )
}
