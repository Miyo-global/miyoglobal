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
import { PageTop } from '@/components/candidate/PageTop'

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
    <div className="flex flex-col gap-lg">
      <PageTop title="Check your pitch">
        Watch it once, fix any typos in the transcript, pick the line under your video, then send it to the
        MIYO desk.
      </PageTop>
      {error && <Banner tone="danger">{error}</Banner>}
      <div className="grid gap-lg sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)] sm:items-start">
        <VideoPlayer
          src={pitch.videoUrl}
          poster={pitch.posterUrl}
          captionsVtt={pitch.captionsVtt}
          durationSec={pitch.durationSec}
          watermark={watermark}
        />
        <section className="rounded-xl border border-outline bg-surface-card p-lg">
          <h2 className="font-heading text-title-lg text-primary">Automatic checks</h2>
          <ul className="mt-sm divide-y divide-outline">
            {rows.map(([label, okay]) => (
              <li key={label} className="flex items-center gap-sm py-sm text-body-md">
                {okay ? (
                  <CircleCheck
                    size={18}
                    strokeWidth={1.8}
                    className="shrink-0 text-success"
                    aria-label="Passed"
                  />
                ) : (
                  <CircleX size={18} strokeWidth={1.8} className="shrink-0 text-danger" aria-label="Failed" />
                )}
                <span className={okay ? 'text-on-surface' : 'font-semibold text-danger'}>{label}</span>
              </li>
            ))}
          </ul>
          {failed.length > 0 && (
            <Banner tone="danger" title="This pitch can't be sent yet" className="mt-md">
              {failed.join('. ')}. {fix}
            </Banner>
          )}
        </section>
      </div>
      <section className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
        <Field
          label="Transcript"
          helper="Edits are for typos only, up to 10% of the text."
          counter={{ value: transcript.length, max: 3000 }}
        >
          {(p) => (
            <Textarea {...p} value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={6} />
          )}
        </Field>
        <fieldset className="mt-xl">
          <legend className="font-heading text-title-md text-primary">Pull quote on your card</legend>
          <p className="mb-md text-body-sm text-text-secondary">
            One sentence companies read under your video.
          </p>
          <div className="flex flex-col gap-sm">
            {options.map((q) => (
              <label
                key={q}
                className="flex min-h-[44px] cursor-pointer items-start gap-md rounded-[12px] border border-outline bg-surface-card p-md text-body-md hover:border-field has-[:checked]:border-primary has-[:checked]:bg-surface"
              >
                <input
                  type="radio"
                  name="quote"
                  className="mt-1 size-4 shrink-0 accent-primary"
                  checked={quote === q}
                  onChange={() => setQuote(q)}
                />
                {q}
              </label>
            ))}
          </div>
        </fieldset>
      </section>
      <div className="sticky bottom-0 z-10 -mx-lg flex flex-col gap-sm border-t border-outline bg-surface-card px-lg py-md sm:static sm:mx-0 sm:flex-row sm:justify-end sm:rounded-xl sm:border">
        <LinkButton href="/c/pitch" variant="secondary" size="lg">
          Record again
        </LinkButton>
        <Button
          variant="accent"
          size="lg"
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
