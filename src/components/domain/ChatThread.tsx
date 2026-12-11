'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Calendar, Download, Lock, Send, Video } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { TimerChip } from '@/components/ui/TimerChip'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatDateTime, formatDualTime, formatTime, GST, IST } from '@/lib/dates'
import { ChatBubble, SystemLine } from './ChatBubble'
import { Recorder } from './Recorder'

export type Msg = {
  id: string
  kind: string
  body: string
  meta: Record<string, unknown> | null
  videoUrl: string | null
  createdAt: string
  readAt: string | null
  mine: boolean
  sender: string | null
  failed?: boolean
}
export type Iv = {
  id: string
  slots: string[]
  status: string
  chosenSlot: string | null
  mode: string
  durationMin: number
  locationOrLink: string
  rating: number | null
  feedback: string | null
}

const MODE: Record<string, string> = { VIDEO: 'Video call', PHONE: 'Phone call', ONSITE: 'Onsite' }

export function ChatThread({
  matchId,
  side,
  initial,
  interviews: initialIv,
  readOnly,
  serverNow,
  replyBy,
  replyBanner,
  viewerZone,
  otherZone,
  videoQuestions,
  canPropose,
  asyncQuestions,
}: {
  matchId: string
  side: 'CANDIDATE' | 'COMPANY' | 'DESK'
  initial: Msg[]
  interviews: Record<string, Iv>
  readOnly: string | null
  serverNow: string
  replyBy: string | null
  replyBanner: string | null
  viewerZone: 'IN' | 'AE'
  otherZone: 'IN' | 'AE'
  videoQuestions: { allowed: boolean; lockText: string | null; used: number }
  canPropose: boolean
  asyncQuestions: string[]
}) {
  const [msgs, setMsgs] = useState<Msg[]>(initial)
  const [ivs, setIvs] = useState(initialIv)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [awaitingReply, setAwaitingReply] = useState(!!replyBy)
  const [vqOpen, setVqOpen] = useState(false)
  const [vq, setVq] = useState(asyncQuestions[0] ?? '')
  const [ivOpen, setIvOpen] = useState(false)
  const [answerFor, setAnswerFor] = useState<Msg | null>(null)
  const [uploading, setUploading] = useState(false)
  const toast = useToast()
  const bottom = useRef<HTMLDivElement>(null)
  const zone = viewerZone === 'AE' ? GST : IST
  const other = otherZone === 'AE' ? GST : IST
  const lastId = msgs.filter((m) => !m.id.startsWith('tmp')).at(-1)?.id

  const refreshIv = useCallback(async () => {
    const r = await api<Record<string, Iv>>(`/api/matches/${matchId}/interviews`)
    if (r.data) setIvs(r.data)
  }, [matchId])

  useEffect(() => {
    const id = setInterval(async () => {
      if (document.hidden) return
      const r = await api<Msg[]>(`/api/matches/${matchId}/messages${lastId ? `?after=${lastId}` : ''}`)
      if (r.data?.length) {
        setMsgs((cur) => [...cur.filter((m) => !r.data!.some((n) => n.id === m.id)), ...r.data!])
        if (r.data.some((m) => m.kind.startsWith('INTERVIEW'))) void refreshIv()
      }
    }, 3000)
    return () => clearInterval(id)
  }, [matchId, lastId, refreshIv])

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [msgs.length])

  const send = async (body: string, kind: 'TEXT' | 'VIDEO_QUESTION' = 'TEXT', tmpId?: string) => {
    const id = tmpId ?? `tmp${Date.now()}`
    if (!tmpId)
      setMsgs((m) => [
        ...m,
        {
          id,
          kind,
          body,
          meta: null,
          videoUrl: null,
          createdAt: new Date().toISOString(),
          readAt: null,
          mine: true,
          sender: null,
        },
      ])
    else setMsgs((m) => m.map((x) => (x.id === id ? { ...x, failed: false } : x)))
    setSending(true)
    const r = await api<{ id: string }>(`/api/matches/${matchId}/messages`, { json: { kind, body } })
    setSending(false)
    if (r.error) {
      setMsgs((m) => m.map((x) => (x.id === id ? { ...x, failed: true } : x)))
      if (r.status !== 0) toast.show(r.error.message, { tone: 'error' })
      return false
    }
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, id: r.data!.id } : x)))
    if (side !== 'CANDIDATE') setAwaitingReply(false)
    return true
  }

  const pick = async (ivId: string, slot: string | null, note?: string) => {
    const r = await api(`/api/interviews/${ivId}/pick`, { json: { slot, note } })
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    await refreshIv()
    toast.show(slot ? 'Interview confirmed.' : 'Sent. The company will propose new times.')
  }

  const answer = async (blobs: Blob[], mime: string) => {
    if (!answerFor) return
    setUploading(true)
    const f = new FormData()
    f.append('file', blobs[0], `answer.${mime.includes('mp4') ? 'mp4' : 'webm'}`)
    f.append('questionId', answerFor.id)
    f.append('body', `Answer to: ${answerFor.body}`)
    const r = await api(`/api/matches/${matchId}/messages`, { method: 'POST', body: f })
    setUploading(false)
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    setAnswerFor(null)
    toast.show('Video answer sent.')
  }

  const answered = new Set(
    msgs.filter((m) => m.kind === 'VIDEO_ANSWER').map((m) => String(m.meta?.questionId ?? '')),
  )
  const now = Date.now() + (new Date(serverNow).getTime() - Date.now())

  return (
    <div className="flex min-h-[60vh] flex-col">
      {awaitingReply && replyBy && side !== 'CANDIDATE' && !readOnly && (
        <div
          className={cn(
            'mb-3 flex flex-wrap items-center gap-3 rounded-md border p-3',
            new Date(replyBy).getTime() - now < 12 * 3600_000
              ? 'border-warning-container bg-warning-container'
              : 'border-outline bg-surface-card',
          )}
          data-testid="reply-banner"
        >
          <TimerChip deadline={replyBy} serverNow={serverNow} suffix=" left to reply" size="lg" />
          <p className="text-body-sm text-on-surface">{replyBanner}</p>
        </div>
      )}
      {readOnly && (
        <Banner tone="info" className="mb-3">
          {readOnly}
        </Banner>
      )}
      <div className="flex flex-1 flex-col gap-md" aria-live="polite" role="log" aria-label="Conversation">
        {msgs.map((m) => {
          if (m.kind === 'SYSTEM') return <SystemLine key={m.id}>{m.body}</SystemLine>
          if (m.kind === 'INTERVIEW_CONFIRMED') {
            const iv = ivs[String(m.meta?.interviewId ?? '')]
            return (
              <div
                key={m.id}
                className="mx-auto max-w-md rounded-md border border-success-container bg-success-container p-3 text-center text-body-sm text-on-surface"
              >
                <p>
                  {iv?.chosenSlot
                    ? `Interview confirmed: ${formatDualTime(iv.chosenSlot, zone, other.tz !== zone.tz ? other : undefined)}, ${iv.durationMin} min, ${MODE[iv.mode]?.toLowerCase()}.`
                    : m.body}
                </p>
                {iv?.locationOrLink && (
                  <p className="mt-1 break-all font-mono text-[13px]">{iv.locationOrLink}</p>
                )}
                {iv && (
                  <a
                    href={`/api/interviews/${iv.id}/ics`}
                    className="mt-2 inline-flex items-center gap-1 text-primary underline"
                    download
                  >
                    <Download size={14} strokeWidth={1.5} /> Add to calendar (.ics)
                  </a>
                )}
              </div>
            )
          }
          if (m.kind === 'INTERVIEW_PROPOSAL') {
            const iv = ivs[String(m.meta?.interviewId ?? '')]
            return (
              <ProposalCard
                key={m.id}
                m={m}
                iv={iv}
                side={side}
                zone={zone}
                other={other}
                now={now}
                onPick={pick}
                readOnly={!!readOnly}
              />
            )
          }
          if (m.kind === 'VIDEO_QUESTION') {
            return (
              <div key={m.id} className={cn('flex flex-col', m.mine ? 'items-end' : 'items-start')}>
                <div className="flex max-w-[85%] flex-col gap-sm rounded-md border border-outline bg-surface-card p-md sm:max-w-[75%]">
                  <p className="text-label-md font-semibold text-primary">Video question from employer</p>
                  <p className="mt-1 text-body-md text-on-surface">{m.body}</p>
                  {side === 'CANDIDATE' && !readOnly && !answered.has(m.id) && (
                    <Button size="sm" variant="primary" className="mt-2" onClick={() => setAnswerFor(m)}>
                      <Video size={16} strokeWidth={1.5} /> Record an answer
                    </Button>
                  )}
                  {answered.has(m.id) && <p className="mt-1 text-body-sm text-text-secondary">Answered</p>}
                </div>
                <span className="mt-1 font-mono text-mono-sm text-text-secondary">
                  {formatTime(m.createdAt, zone)}
                </span>
              </div>
            )
          }
          if (m.kind === 'VIDEO_ANSWER') {
            return (
              <div
                key={m.id}
                className={cn('flex flex-col', m.mine ? 'items-end' : 'items-start')}
                data-testid="video-answer"
              >
                <div className="w-full max-w-[260px] overflow-hidden rounded-md border border-outline bg-surface-card">
                  {m.videoUrl && (
                    <video
                      src={m.videoUrl}
                      controls
                      playsInline
                      controlsList="nodownload"
                      className="aspect-[9/16] w-full bg-deep-navy"
                    />
                  )}
                  <p className="p-2 text-body-sm text-on-surface">{m.body}</p>
                </div>
                <span className="mt-1 font-mono text-mono-sm text-text-secondary">
                  {formatTime(m.createdAt, zone)}
                </span>
              </div>
            )
          }
          return (
            <ChatBubble
              key={m.id}
              mine={m.mine}
              time={formatTime(m.createdAt, zone)}
              seen={m.mine && m.readAt ? formatTime(m.readAt, zone) : null}
              sender={!m.mine ? (m.sender ?? undefined) : undefined}
              failed={m.failed}
              onRetry={() => send(m.body, 'TEXT', m.id)}
            >
              {m.body}
            </ChatBubble>
          )
        })}
        <div ref={bottom} />
      </div>

      {!readOnly && (
        <form
          className="sticky bottom-0 mt-lg flex flex-col gap-sm rounded-md border border-outline bg-surface-card p-md pb-[max(12px,env(safe-area-inset-bottom))]"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!text.trim() || sending) return
            const body = text.trim()
            setText('')
            await send(body)
          }}
        >
          <label htmlFor="composer" className="sr-only">
            Message
          </label>
          <Textarea
            id="composer"
            value={text}
            maxLength={2000}
            rows={Math.min(5, Math.max(2, text.split('\n').length))}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
            placeholder="Write a message"
          />
          <div className="flex flex-wrap items-center gap-2">
            {side !== 'CANDIDATE' && (
              <>
                {videoQuestions.allowed ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={videoQuestions.used >= 2}
                    onClick={() => setVqOpen(true)}
                  >
                    <Video size={16} strokeWidth={1.5} /> Video question
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabledReason={videoQuestions.lockText}
                  >
                    <Lock size={16} strokeWidth={1.5} /> Video question
                  </Button>
                )}
                {canPropose && (
                  <Button type="button" variant="secondary" size="sm" onClick={() => setIvOpen(true)}>
                    <Calendar size={16} strokeWidth={1.5} /> Propose interview
                  </Button>
                )}
              </>
            )}
            <span className="ml-auto font-mono text-mono-sm text-text-secondary">{text.length}/2000</span>
            <Button type="submit" variant="primary" size="md" disabled={!text.trim()}>
              <Send size={16} strokeWidth={1.5} /> Send
            </Button>
          </div>
          {side !== 'CANDIDATE' && !videoQuestions.allowed && videoQuestions.lockText && (
            <p className="text-body-sm text-text-secondary">{videoQuestions.lockText}</p>
          )}
        </form>
      )}

      <Sheet
        open={vqOpen}
        onOpenChange={setVqOpen}
        title="Send a video question"
        description={`The candidate answers on video, up to 90 seconds. You can send ${2 - videoQuestions.used} more.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setVqOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!vq.trim() || vq.length > 200}
              onClick={async () => {
                if (await send(vq.trim(), 'VIDEO_QUESTION')) setVqOpen(false)
              }}
            >
              Send question
            </Button>
          </>
        }
      >
        {asyncQuestions.length > 0 && (
          <Field label="From the role">
            {(p) => (
              <Select
                {...p}
                value={asyncQuestions.includes(vq) ? vq : ''}
                onChange={(e) => setVq(e.target.value)}
              >
                <option value="">Write my own</option>
                {asyncQuestions.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <Field label="Question" counter={{ value: vq.length, max: 200 }} className="mt-3">
          {(p) => <Textarea {...p} value={vq} onChange={(e) => setVq(e.target.value)} rows={3} />}
        </Field>
      </Sheet>

      <ProposeSheet open={ivOpen} onOpenChange={setIvOpen} matchId={matchId} zone={zone} onDone={refreshIv} />

      <Sheet
        open={!!answerFor}
        onOpenChange={(o) => !o && setAnswerFor(null)}
        title="Answer on video"
        description={answerFor?.body}
      >
        {uploading ? (
          <p className="text-body-md text-on-surface" role="status">
            Sending your answer
          </p>
        ) : (
          answerFor && (
            <Recorder
              compact
              prompts={[{ key: 'answer', label: 'Your answer', ask: answerFor.body, maxSec: 90 }]}
              onComplete={answer}
            />
          )
        )}
      </Sheet>
    </div>
  )
}

function ProposalCard({
  m,
  iv,
  side,
  zone,
  other,
  now,
  onPick,
  readOnly,
}: {
  m: Msg
  iv?: Iv
  side: string
  zone: typeof IST
  other: typeof IST
  now: number
  onPick: (id: string, slot: string | null, note?: string) => void
  readOnly: boolean
}) {
  const [sel, setSel] = useState<string | null>(null)
  const [none, setNone] = useState(false)
  const [note, setNote] = useState('')
  if (!iv) return <SystemLine>{m.body}</SystemLine>
  return (
    <div className={cn('flex flex-col', m.mine ? 'items-end' : 'items-start')} data-testid="interview-card">
      <div className="w-full max-w-md rounded-md border-2 border-brand-gold bg-surface-card p-md">
        <p className="text-label-sm tracking-wider uppercase text-text-secondary">
          Interview · {MODE[iv.mode]} · {iv.durationMin} min
        </p>
        {iv.status === 'CONFIRMED' && iv.chosenSlot ? (
          <p className="mt-2 text-body-md text-on-surface">
            Confirmed for {formatDualTime(iv.chosenSlot, zone, other.tz !== zone.tz ? other : undefined)}
          </p>
        ) : iv.status === 'CANCELLED' ? (
          <p className="mt-2 text-body-md text-on-surface">These times did not work.</p>
        ) : (
          <>
            <ul className="mt-2 space-y-1.5">
              {iv.slots.map((s) => {
                const past = new Date(s).getTime() <= now
                return (
                  <li key={s}>
                    {side === 'CANDIDATE' && !readOnly ? (
                      <label
                        className={cn(
                          'flex min-h-[44px] items-center gap-3 rounded border px-3',
                          past
                            ? 'border-outline text-text-secondary'
                            : 'cursor-pointer border-outline has-[:checked]:border-primary',
                        )}
                      >
                        <input
                          type="radio"
                          name={`slot-${iv.id}`}
                          disabled={past}
                          checked={sel === s}
                          onChange={() => setSel(s)}
                          className="accent-primary"
                        />
                        <span className="text-body-md">
                          {formatDualTime(s, zone, other.tz !== zone.tz ? other : undefined)}
                        </span>
                        {past && <span className="ml-auto text-body-sm">This time has passed</span>}
                      </label>
                    ) : (
                      <span className="block text-body-md text-on-surface">
                        {formatDualTime(s, zone, other.tz !== zone.tz ? other : undefined)}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
            {iv.locationOrLink && (
              <p className="mt-2 break-all text-body-sm text-text-secondary">{iv.locationOrLink}</p>
            )}
            {side === 'CANDIDATE' && !readOnly && (
              <div className="mt-3 space-y-2">
                {none ? (
                  <>
                    <Field label="What works for you?">
                      {(p) => (
                        <Input
                          {...p}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="e.g. Any weekday after 4 pm"
                        />
                      )}
                    </Field>
                    <Button size="sm" variant="secondary" onClick={() => onPick(iv.id, null, note)}>
                      Send
                    </Button>
                  </>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={!sel}
                      onClick={() => sel && onPick(iv.id, sel)}
                    >
                      Pick this time
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setNone(true)}>
                      None of these work
                    </Button>
                  </div>
                )}
              </div>
            )}
            {side !== 'CANDIDATE' && (
              <p className="mt-2 text-body-sm text-text-secondary">
                Waiting for the candidate to pick a time.
              </p>
            )}
          </>
        )}
      </div>
      <span className="mt-1 font-mono text-mono-sm text-text-secondary">
        {formatDateTime(m.createdAt, zone)}
      </span>
    </div>
  )
}

function ProposeSheet({
  open,
  onOpenChange,
  matchId,
  zone,
  onDone,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  matchId: string
  zone: typeof IST
  onDone: () => void
}) {
  const [mode, setMode] = useState<'VIDEO' | 'PHONE' | 'ONSITE'>('VIDEO')
  const [dur, setDur] = useState<30 | 45 | 60>(45)
  const [slots, setSlots] = useState<string[]>(['', '', ''])
  const [where, setWhere] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const offset = zone.tz === 'Asia/Dubai' ? '+04:00' : '+05:30'
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Propose an interview"
      description={`Offer 1 to 3 times in ${zone.label}. The candidate sees them in their own time zone.`}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={busy}
            onClick={async () => {
              setErr(null)
              const picked = slots.filter(Boolean).map((s) => new Date(`${s}:00${offset}`).toISOString())
              if (!picked.length) return setErr('Offer at least one time.')
              setBusy(true)
              const r = await api(`/api/matches/${matchId}/interviews`, {
                json: { slots: picked, mode, durationMin: dur, locationOrLink: where },
              })
              setBusy(false)
              if (r.error) return setErr(r.error.message)
              onOpenChange(false)
              setSlots(['', '', ''])
              onDone()
            }}
          >
            Send times
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {err && <p className="text-body-sm text-danger">{err}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Mode">
            {(p) => (
              <Select {...p} value={mode} onChange={(e) => setMode(e.target.value as 'VIDEO')}>
                <option value="VIDEO">Video call</option>
                <option value="PHONE">Phone call</option>
                <option value="ONSITE">Onsite</option>
              </Select>
            )}
          </Field>
          <Field label="Length">
            {(p) => (
              <Select {...p} value={dur} onChange={(e) => setDur(Number(e.target.value) as 45)}>
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </Select>
            )}
          </Field>
        </div>
        {slots.map((s, i) => (
          <Field key={i} label={`Time ${i + 1}${i ? ' (optional)' : ''} · ${zone.label}`}>
            {(p) => (
              <Input
                {...p}
                type="datetime-local"
                value={s}
                onChange={(e) => setSlots(slots.map((x, j) => (j === i ? e.target.value : x)))}
              />
            )}
          </Field>
        ))}
        <Field label={mode === 'ONSITE' ? 'Address' : mode === 'VIDEO' ? 'Meeting link' : 'Phone number'}>
          {(p) => <Input {...p} value={where} onChange={(e) => setWhere(e.target.value)} />}
        </Field>
      </div>
    </Sheet>
  )
}
