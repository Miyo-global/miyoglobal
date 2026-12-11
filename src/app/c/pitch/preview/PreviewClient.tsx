'use client'

import { useState } from 'react'
import { CircleCheck, CircleX } from '@/components/icons'
import { VideoPlayer } from '@/components/domain/VideoPlayer'
import { Button, LinkButton } from '@/components/ui/Button'
import { Field, Textarea } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import type { PitchView } from '@/lib/views'

type Checks = { lengthOk: boolean; audioOk: boolean; faceDetected: boolean; profanity: boolean }

export function PreviewClient({
  pitch,
  checks,
  quotes,
  watermark,
}: {
  pitch: PitchView & { status: string; pullQuote: string }
  checks: Checks
  quotes: string[]
  watermark: string
}) {
  const [transcript, setTranscript] = useState(pitch.transcript)
  const [quote, setQuote] = useState(pitch.pullQuote)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()
  const options = Array.from(new Set([pitch.pullQuote, ...quotes].filter(Boolean))).slice(0, 5)

  const save = async () => {
    setBusy('save')
    setError(null)
    const r = await api(`/api/pitch/${pitch.id}`, { method: 'PATCH', json: { transcript, pullQuote: quote } })
    setBusy(null)
    if (r.error) setError(r.error.message)
    else toast.show('Transcript saved.')
    return !r.error
  }

  const submit = async () => {
    if (transcript !== pitch.transcript || quote !== pitch.pullQuote) {
      if (!(await save())) return
    }
    setBusy('submit')
    setError(null)
    const r = await api(`/api/pitch/${pitch.id}/submit`, { method: 'POST' })
    setBusy(null)
    if (r.error) return setError(r.error.message)
    flashNext('Sent to the MIYO desk. We review pitches within one working day, usually by 18:00 IST.')
    window.location.href = '/c/home'
  }

  const rows: [string, boolean][] = [
    [
      checks.lengthOk
        ? `Length ${pitch.durationSec} seconds`
        : `Length ${pitch.durationSec} seconds, needs 15 to 60`,
      checks.lengthOk,
    ],
    [checks.audioOk ? 'Audio is present' : "We couldn't hear any audio", checks.audioOk],
    ['Face in frame', checks.faceDetected],
    [checks.profanity ? 'Transcript has words we can’t publish' : 'Transcript is clean', !checks.profanity],
  ]

  const failed = rows.filter(([, ok]) => !ok).map(([l]) => l)
  const fix = !checks.lengthOk
    ? 'Record again and keep the whole pitch between 15 and 60 seconds.'
    : !checks.audioOk
      ? 'Check your microphone is on and not muted, then record again.'
      : 'Record again without those words, or fix a typo in the transcript below.'

  return (
    <div className="space-y-5">
      <div>
        <p className="text-label-sm tracking-wider uppercase text-text-secondary">Preview</p>
        <h1 className="font-headline text-headline-lg-mobile text-primary">Check your pitch</h1>
      </div>
      <VideoPlayer
        src={pitch.videoUrl}
        poster={pitch.posterUrl}
        captionsVtt={pitch.captionsVtt}
        durationSec={pitch.durationSec}
        watermark={watermark}
      />
      {error && <Banner tone="danger">{error}</Banner>}
      {failed.length > 0 && (
        <Banner tone="danger" title="This pitch can't be sent yet">
          {failed.join('. ')}. {fix}
        </Banner>
      )}
      <section>
        <h2 className="mb-2 text-title-md text-on-surface">Automatic checks</h2>
        <ul className="space-y-1.5">
          {rows.map(([label, okay]) => (
            <li key={label} className="flex items-center gap-2 text-body-md">
              {okay ? (
                <CircleCheck size={18} strokeWidth={1.5} className="text-success" aria-label="Passed" />
              ) : (
                <CircleX size={18} strokeWidth={1.5} className="text-danger" aria-label="Failed" />
              )}
              {label}
            </li>
          ))}
        </ul>
      </section>
      <Field
        label="Transcript"
        helper="Edits are for typos only, up to 10% of the text."
        counter={{ value: transcript.length, max: 3000 }}
      >
        {(p) => (
          <Textarea {...p} value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={5} />
        )}
      </Field>
      <fieldset>
        <legend className="mb-2 text-title-md text-on-surface">Pull quote on your card</legend>
        <p className="mb-2 text-body-sm text-text-secondary">One sentence companies read under your video.</p>
        {options.map((q) => (
          <label
            key={q}
            className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded border border-outline bg-surface-card p-3 text-body-md has-[:checked]:border-primary"
          >
            <input
              type="radio"
              name="quote"
              className="mt-1 accent-navy-900"
              checked={quote === q}
              onChange={() => setQuote(q)}
            />
            {q}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-2 sm:flex-row">
        <LinkButton href="/c/pitch" variant="secondary" size="lg" full>
          Record again
        </LinkButton>
        <Button
          variant="accent"
          size="lg"
          full
          loading={busy === 'submit'}
          disabledReason={!checks.lengthOk || !checks.audioOk ? fix : null}
          onClick={submit}
        >
          Submit for review
        </Button>
      </div>
    </div>
  )
}
