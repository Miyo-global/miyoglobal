'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatTime } from '@/lib/dates'

type Item = {
  id: string
  order: number
  kind: string
  prompt: string
  options: string[] | null
  response: string | null
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function ExamClient({
  id,
  skill,
  items,
  remainingSec,
}: {
  id: string
  skill: string
  items: Item[]
  remainingSec: number
}) {
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(items.map((i) => [i.id, i.response])),
  )
  const [left, setLeft] = useState(remainingSec)
  const [saved, setSaved] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const integ = useRef({ tabSwitches: 0, pastes: 0, fullscreenExits: 0 })
  const shownAt = useRef(Date.now())
  const pending = useRef<Record<string, string | null>>({})
  const end = useRef(Date.now() + remainingSec * 1000)
  const submitted = useRef(false)
  const escaped = useRef(false)
  const item = items[idx]

  const flush = useCallback(async () => {
    const entries = Object.entries(pending.current)
    for (const [itemId, response] of entries) {
      const r = await api<{ savedAt: string }>(`/api/assessments/${id}/items/${itemId}`, {
        method: 'PUT',
        json: { response, timeSpentSec: 0 },
      })
      if (r.status === 0) {
        setOffline(true)
        localStorage.setItem(`miyo_exam_${id}`, JSON.stringify(pending.current))
        return
      }
      delete pending.current[itemId]
      if (r.data) setSaved(formatTime(r.data.savedAt))
    }
    setOffline(false)
    localStorage.removeItem(`miyo_exam_${id}`)
  }, [id])

  const submit = useCallback(
    async (auto: boolean) => {
      if (submitted.current) return
      submitted.current = true
      setBusy(true)
      await flush()
      await api(`/api/assessments/${id}/submit`, { json: integ.current })
      if (auto) flashNext("Time's up. We submitted your answers.")
      window.location.href = `/c/assessments/${id}/result`
    },
    [flush, id],
  )

  useEffect(() => {
    const t = setInterval(() => {
      const l = Math.max(0, Math.round((end.current - Date.now()) / 1000))
      setLeft(l)
      if (l <= 0) void submit(true)
    }, 500)
    return () => clearInterval(t)
  }, [submit])

  useEffect(() => {
    const vis = () => {
      if (document.hidden) integ.current.tabSwitches += 1
    }
    const fs = () => {
      if (!document.fullscreenElement) integ.current.fullscreenExits += 1
    }
    document.addEventListener('visibilitychange', vis)
    document.addEventListener('fullscreenchange', fs)
    const t = setInterval(() => {
      void api(`/api/assessments/${id}/integrity`, { json: integ.current })
      if (Object.keys(pending.current).length) void flush()
    }, 10_000)
    const on = () => void flush()
    window.addEventListener('online', on)
    const cached = localStorage.getItem(`miyo_exam_${id}`)
    if (cached) {
      try {
        pending.current = JSON.parse(cached)
        void flush()
      } catch {}
    }
    return () => {
      document.removeEventListener('visibilitychange', vis)
      document.removeEventListener('fullscreenchange', fs)
      window.removeEventListener('online', on)
      clearInterval(t)
    }
  }, [id, flush])

  const choose = async (value: string | null) => {
    setAnswers((a) => ({ ...a, [item.id]: value }))
    const spent = Math.round((Date.now() - shownAt.current) / 1000)
    pending.current[item.id] = value
    if (item.kind === 'MCQ') {
      const r = await api<{ savedAt: string }>(`/api/assessments/${id}/items/${item.id}`, {
        method: 'PUT',
        json: { response: value, timeSpentSec: spent },
      })
      if (r.status === 0) {
        setOffline(true)
        localStorage.setItem(`miyo_exam_${id}`, JSON.stringify(pending.current))
      } else {
        delete pending.current[item.id]
        if (r.data) setSaved(formatTime(r.data.savedAt))
        if (r.error?.code === 'DEADLINE_PASSED') void submit(true)
      }
      shownAt.current = Date.now()
    }
  }

  const go = async (n: number) => {
    if (item.kind === 'SHORT_TASK' && pending.current[item.id] !== undefined) await flush()
    shownAt.current = Date.now()
    setIdx(n)
  }

  const unanswered = items.filter((i) => !answers[i.id]).length

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 -mx-lg border-b border-outline bg-surface-card px-lg py-sm sm:-mx-2xl sm:px-2xl lg:mx-0 lg:rounded-xl lg:border lg:px-lg">
        <div className="flex items-center justify-between gap-md">
          <p className="min-w-0 text-body-sm text-on-surface">
            <span className="font-semibold">{skill} exam</span> · question <span>{idx + 1}</span> of{' '}
            <span>{items.length}</span>
          </p>
          <span
            className={cn(
              'tabular shrink-0 rounded-full px-md py-xs text-label-lg',
              left <= 120
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-surface-container text-primary',
            )}
            aria-label="Time left"
            role="timer"
          >
            {clock(left)}
          </span>
        </div>
        <div className="mt-sm h-1.5 w-full overflow-hidden rounded-full bg-surface-container" aria-hidden>
          <div
            className="h-1.5 rounded-full bg-primary transition-[width] duration-base"
            style={{ width: `${((items.length - unanswered) / items.length) * 100}%` }}
          />
        </div>
        <p className="mt-xs text-label-sm text-text-secondary" aria-live="polite">
          {items.length - unanswered} of {items.length} answered
          {offline ? ' · offline, saved on this device' : saved ? ` · saved ${saved}` : ''}
        </p>
      </div>
      {offline && (
        <Banner tone="warning">
          You&apos;re offline. Answers are saved on this device and will send when you reconnect.
        </Banner>
      )}
      <nav aria-label="Question map" className="flex flex-wrap gap-1.5">
        {items.map((q, i) => (
          <button
            key={q.id}
            onClick={() => go(i)}
            aria-current={i === idx ? 'step' : undefined}
            aria-label={`Question ${i + 1}${answers[q.id] ? ', answered' : ''}`}
            className={cn(
              'tabular size-10 rounded-[10px] border text-label-md',
              i === idx
                ? 'border-primary bg-primary text-on-primary'
                : answers[q.id]
                  ? 'border-navy-300 bg-navy-100 text-primary'
                  : 'border-outline bg-surface-card text-on-surface hover:border-field',
            )}
          >
            {i + 1}
          </button>
        ))}
      </nav>
      <section
        aria-labelledby="q"
        className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]"
      >
        <p className="text-label-sm text-text-secondary">
          {item.kind === 'SHORT_TASK' ? 'Short task' : 'Multiple choice'}
        </p>
        <h1 id="q" className="mt-xs font-heading text-title-lg text-primary">
          {item.prompt}
        </h1>
        {item.kind === 'MCQ' && item.options ? (
          <fieldset className="mt-4 space-y-2">
            <legend className="sr-only">Options</legend>
            {item.options.map((o, oi) => (
              <label
                key={oi}
                className="flex min-h-[52px] cursor-pointer items-center gap-md rounded-[12px] border border-outline bg-surface-card px-lg py-sm hover:border-field has-[:checked]:border-primary has-[:checked]:bg-surface has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-focus"
              >
                <input
                  type="radio"
                  name={item.id}
                  className="size-4 shrink-0 accent-primary"
                  checked={answers[item.id] === String(oi)}
                  onChange={() => choose(String(oi))}
                />
                <span className="text-body-md text-on-surface">{o}</span>
              </label>
            ))}
          </fieldset>
        ) : (
          <div className="mt-4">
            <label htmlFor="task" className="sr-only">
              Your answer
            </label>
            <Textarea
              id="task"
              rows={12}
              maxLength={1500}
              className="text-body-sm"
              value={answers[item.id] ?? ''}
              onPaste={() => (integ.current.pastes += 1)}
              onChange={(e) => {
                setAnswers((a) => ({ ...a, [item.id]: e.target.value }))
                pending.current[item.id] = e.target.value
              }}
              onBlur={() => void flush()}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  escaped.current = true
                  return
                }
                if (e.key !== 'Tab' || e.shiftKey || escaped.current) {
                  escaped.current = false
                  return
                }
                e.preventDefault()
                const el = e.currentTarget
                const v = el.value
                const at = el.selectionStart
                const next = `${v.slice(0, at)}  ${v.slice(el.selectionEnd)}`.slice(0, 1500)
                setAnswers((a) => ({ ...a, [item.id]: next }))
                pending.current[item.id] = next
                requestAnimationFrame(() => el.setSelectionRange(at + 2, at + 2))
              }}
              aria-describedby="task-help"
            />
            <div className="mt-xs flex justify-between gap-md text-label-sm text-text-secondary">
              <span id="task-help">
                Tab adds two spaces · Esc then Tab leaves the box · Saved when you leave the box and every 10
                seconds · Pastes are logged
              </span>
              <span className="tabular shrink-0">{(answers[item.id] ?? '').length}/1500</span>
            </div>
          </div>
        )}
      </section>
      <div className="flex flex-wrap items-center justify-end gap-sm">
        <div className="flex flex-wrap justify-end gap-sm">
          <Button variant="secondary" disabled={idx === 0} onClick={() => go(idx - 1)}>
            Previous
          </Button>
          {idx < items.length - 1 ? (
            <Button variant="primary" onClick={() => go(idx + 1)}>
              Next
            </Button>
          ) : null}
          <Button
            variant={idx === items.length - 1 ? 'accent' : 'secondary'}
            onClick={() => setConfirm(true)}
          >
            Submit exam
          </Button>
        </div>
      </div>
      <Sheet
        open={confirm}
        onOpenChange={setConfirm}
        title="Submit your exam?"
        description={
          unanswered
            ? `${unanswered} ${unanswered === 1 ? 'question is' : 'questions are'} unanswered. You can't change answers after you submit.`
            : "You've answered every question. You can't change answers after you submit."
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Keep working
            </Button>
            <Button variant="accent" loading={busy} onClick={() => submit(false)}>
              Submit exam
            </Button>
          </>
        }
      />
    </div>
  )
}
