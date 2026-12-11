'use client'

import { useState } from 'react'
import { CircleCheck, CircleX } from '@/components/icons'
import { VideoPlayer } from '@/components/domain/VideoPlayer'
import { Button } from '@/components/ui/Button'
import { Field, Textarea } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import type { PitchView } from '@/lib/views'

export function PitchReview({
  id,
  name,
  title,
  submitted,
  pitch,
  pullQuote,
  checks,
  version,
}: {
  id: string
  name: string
  title: string
  submitted: string
  pitch: PitchView
  pullQuote: string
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
  return (
    <Card>
      <div className="grid gap-5 md:grid-cols-[240px_1fr]">
        <VideoPlayer
          src={pitch.videoUrl}
          poster={pitch.posterUrl}
          captionsVtt={pitch.captionsVtt}
          durationSec={pitch.durationSec}
          watermark="MIYO desk review"
          transcriptFallback={pitch.transcript}
        />
        <div className="min-w-0 space-y-3">
          <div>
            <h2 className="text-title-md text-on-surface">{name}</h2>
            <p className="text-body-sm text-text-secondary">
              {title} · version <span className="font-mono">{version}</span> ·{' '}
              <span className="font-mono">{pitch.durationSec}s</span>
            </p>
            <p className="text-body-sm text-text-secondary">Submitted {submitted}</p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm">
            {[
              ['Length', checks.lengthOk],
              ['Audio', checks.audioOk],
              ['Face', checks.faceDetected],
              ['Clean words', !checks.profanity],
            ].map(([l, ok]) => (
              <li key={String(l)} className="flex items-center gap-1.5">
                {ok ? (
                  <CircleCheck size={16} strokeWidth={1.5} className="text-success" />
                ) : (
                  <CircleX size={16} strokeWidth={1.5} className="text-danger" />
                )}{' '}
                {l}
              </li>
            ))}
          </ul>
          <p className="border-l-2 border-brand-gold pl-3 text-body-md text-on-surface">{pullQuote}</p>
          <details>
            <summary className="cursor-pointer text-body-sm text-primary">Transcript</summary>
            <p className="mt-2 text-body-sm text-on-surface">{pitch.transcript}</p>
          </details>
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
          <div className="flex flex-wrap gap-2">
            <Button variant="accent" loading={busy === 'APPROVED'} onClick={() => decide('APPROVED')}>
              Approve
            </Button>
            <Button
              variant="secondary"
              loading={busy === 'CHANGES_REQUESTED'}
              onClick={() => decide('CHANGES_REQUESTED')}
            >
              Request changes
            </Button>
            <Button variant="danger" loading={busy === 'REJECTED'} onClick={() => decide('REJECTED')}>
              Reject
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}
