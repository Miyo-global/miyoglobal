'use client'

import { cn } from '@/lib/cn'
import { useEffect, useRef, useState } from 'react'
import { Recorder } from '@/components/domain/Recorder'
import { Button } from '@/components/ui/Button'
import { Field, Textarea } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { api } from '@/lib/api'

type Item = {
  id: string
  order: number
  kind: string
  prompt: string
  hasVideo: boolean
  response: string | null
}

export function InterviewClient({ id, title, items: initial }: { id: string; title: string; items: Item[] }) {
  const [items, setItems] = useState(initial)
  const [idx, setIdx] = useState(() =>
    Math.max(
      0,
      initial.findIndex((i) => !i.hasVideo && !i.response),
    ),
  )
  const [phase, setPhase] = useState<'think' | 'answer' | 'saving' | 'scoring' | 'failed'>('think')
  const [think, setThink] = useState(30)
  const [text, setText] = useState('')
  const [textMode, setTextMode] = useState(false)
  const [retakes, setRetakes] = useState(1)
  const [err, setErr] = useState<string | null>(null)
  const pendingBlob = useRef<Blob | null>(null)
  const started = useRef(Date.now())
  const integ = useRef({ tabSwitches: 0, pastes: 0, fullscreenExits: 0 })
  const total = items.length + (items.some((i) => i.kind === 'FOLLOW_UP') ? 0 : 1)
  const item = items[idx]

  useEffect(() => {
    const vis = () => document.hidden && (integ.current.tabSwitches += 1)
    document.addEventListener('visibilitychange', vis)
    const t = setInterval(() => void api(`/api/assessments/${id}/integrity`, { json: integ.current }), 10_000)
    return () => {
      document.removeEventListener('visibilitychange', vis)
      clearInterval(t)
    }
  }, [id])

  useEffect(() => {
    if (phase !== 'think') return
    setThink(30)
    const t = setInterval(() => setThink((s) => (s <= 1 ? (clearInterval(t), 0) : s - 1)), 1000)
    return () => clearInterval(t)
  }, [phase, idx])

  useEffect(() => {
    if (phase === 'think' && think === 0) setPhase('answer')
  }, [think, phase])

  const next = async () => {
    const r = await api<{ items: Item[] }>(`/api/assessments/${id}`)
    const fresh = r.data?.items ?? items
    setItems(fresh)
    const n = fresh.findIndex((i) => !i.hasVideo && !i.response)
    if (n === -1) {
      setPhase('scoring')
      await api(`/api/assessments/${id}/submit`, { json: integ.current })
      await new Promise((res) => setTimeout(res, 2000))
      window.location.href = `/c/assessments/${id}/result`
      return
    }
    setIdx(n)
    setRetakes(1)
    setText('')
    started.current = Date.now()
    setPhase('think')
  }

  const saveVideo = async (blob: Blob, mime: string) => {
    pendingBlob.current = blob
    setPhase('saving')
    setErr(null)
    const f = new FormData()
    f.append('file', blob, `answer.${mime.includes('mp4') ? 'mp4' : 'webm'}`)
    f.append('timeSpentSec', String(Math.round((Date.now() - started.current) / 1000)))
    const r = await api(`/api/assessments/${id}/items/${item.id}`, { method: 'PUT', body: f })
    if (r.error) {
      setPhase('failed')
      setErr(r.status === 0 ? 'Upload stopped. Check your connection and try again.' : r.error.message)
      return
    }
    await next()
  }

  const saveText = async () => {
    setPhase('saving')
    const r = await api(`/api/assessments/${id}/items/${item.id}`, {
      method: 'PUT',
      json: { response: text, timeSpentSec: Math.round((Date.now() - started.current) / 1000) },
    })
    if (r.error) {
      setPhase('answer')
      return setErr(r.error.message)
    }
    await next()
  }

  if (phase === 'scoring')
    return (
      <div className="py-16 text-center" role="status">
        <h1 className="font-heading text-h1 text-primary">Scoring your interview</h1>
        <p className="mt-2 text-body-md text-on-surface">
          Scoring your interview. This takes under a minute.
        </p>
      </div>
    )

  return (
    <div className="flex flex-col gap-lg">
      <p className="text-label-md text-text-secondary">
        AI interview · {title} · question <span>{idx + 1}</span> of <span>{Math.max(total, 5)}</span>
      </p>
      <ol className="flex gap-xs" aria-label="Interview progress">
        {Array.from({ length: Math.max(total, 5) }).map((_, i) => (
          <li
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              i < idx ? 'bg-success' : i === idx ? 'bg-brand-gold' : 'bg-surface-container',
            )}
          >
            <span className="sr-only">
              Question {i + 1}: {i < idx ? 'answered' : i === idx ? 'current' : 'to come'}
            </span>
          </li>
        ))}
      </ol>
      <ol className="grid grid-cols-3 gap-xs text-center text-label-sm" aria-label="Stage for this question">
        {(
          [
            ['think', '1 · Think'],
            ['answer', '2 · Answer'],
            ['saving', '3 · Save'],
          ] as const
        ).map(([k, label]) => {
          const order = { think: 0, answer: 1, saving: 2, failed: 1, scoring: 2 }
          const on = order[phase] === order[k]
          const done = order[phase] > order[k]
          return (
            <li
              key={k}
              aria-current={on ? 'step' : undefined}
              className={cn(
                'rounded-[10px] border px-sm py-xs',
                on
                  ? 'border-primary bg-primary text-on-primary'
                  : done
                    ? 'border-success-container bg-success-container text-on-success-container'
                    : 'border-outline text-text-secondary',
              )}
            >
              {label}
            </li>
          )
        })}
      </ol>
      <div
        className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]"
        data-testid="interview-question"
      >
        {item.kind === 'FOLLOW_UP' && <p className="mb-xs text-label-sm text-text-secondary">Follow-up</p>}
        <h1 className="font-heading text-title-lg text-primary">{item.prompt}</h1>
      </div>
      {err && (
        <Banner
          tone="danger"
          action={
            phase === 'failed' && pendingBlob.current ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => saveVideo(pendingBlob.current!, pendingBlob.current!.type)}
              >
                Try again
              </Button>
            ) : undefined
          }
        >
          {err}
        </Banner>
      )}
      {phase === 'think' && (
        <div className="space-y-3">
          <p className="text-body-md text-on-surface">
            Take <span className="tabular font-semibold">{think}</span> seconds to think. Recording opens
            after that.
          </p>
          <div className="h-2 w-full rounded-full bg-surface-container" aria-hidden>
            <div
              className="h-2 rounded-full bg-brand-gold transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
              style={{ width: `${(think / 30) * 100}%` }}
            />
          </div>
          <Button variant="secondary" onClick={() => setPhase('answer')}>
            I&apos;m ready
          </Button>
        </div>
      )}
      {phase === 'answer' &&
        (textMode ? (
          <div className="space-y-3">
            <Field
              label="Your answer"
              helper="Answered in text. The score card will say so."
              counter={{ value: text.length, max: 2000 }}
            >
              {(p) => (
                <Textarea
                  {...p}
                  value={text}
                  maxLength={2000}
                  rows={8}
                  onChange={(e) => setText(e.target.value)}
                />
              )}
            </Field>
            <Button variant="primary" disabled={text.trim().length < 10} onClick={saveText}>
              Save and continue
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-sm">
            <Recorder
              key={item.id}
              compact
              prompts={[
                {
                  key: item.id,
                  label: `Question ${idx + 1}`,
                  ask: 'Answer in up to 2 minutes.',
                  maxSec: 120,
                },
              ]}
              onComplete={(blobs, mime) => saveVideo(blobs[0], mime)}
              canRetake={retakes > 0}
              onRetake={() => setRetakes((r) => Math.max(0, r - 1))}
            />
            <div className="flex flex-wrap items-center justify-between gap-sm border-t border-outline pt-sm">
              <p className="text-body-sm text-text-secondary">
                Retake (<span className="tabular">{retakes}</span> left) before you use the take.
              </p>
              <Button variant="ghost" size="sm" onClick={() => setTextMode(true)}>
                Camera not working? Answer in text
              </Button>
            </div>
          </div>
        ))}
      {phase === 'saving' && (
        <div className="rounded-xl border border-outline bg-surface-card p-lg" role="status">
          <p className="font-semibold text-on-surface">Saving your answer</p>
          <p className="text-body-sm text-text-secondary">Uploading the video. Keep this page open.</p>
        </div>
      )}
    </div>
  )
}
