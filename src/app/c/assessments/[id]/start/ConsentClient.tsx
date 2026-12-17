'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Field'
import { Banner, DefList } from '@/components/ui/Misc'
import { api } from '@/lib/api'

export function ConsentClient({
  type,
  skillId,
  title,
  testLimitSec,
}: {
  type: 'EXAM' | 'INTERVIEW'
  skillId?: string
  title: string
  testLimitSec?: number
}) {
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [cam, setCam] = useState<'idle' | 'ok' | 'fail'>('idle')
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (type !== 'INTERVIEW') return
    let stream: MediaStream | null = null
    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: true })
      .then((s) => {
        stream = s
        if (video.current) {
          video.current.srcObject = s
          void video.current.play().catch(() => {})
        }
        setCam('ok')
      })
      .catch(() => setCam('fail'))
    return () => stream?.getTracks().forEach((t) => t.stop())
  }, [type])
  const start = async () => {
    setBusy(true)
    setErr(null)
    const r = await api<{ id: string }>('/api/assessments', {
      json: { type, skillId, consent: ok, testLimitSec },
    })
    setBusy(false)
    if (r.error) {
      if (r.error.code === 'ASSESSMENT_IN_PROGRESS' && r.error.assessmentId)
        return (window.location.href = `/c/assessments/${r.error.assessmentId}/${type === 'EXAM' ? 'exam' : 'interview'}`)
      return setErr(r.error.message)
    }
    window.location.href = `/c/assessments/${r.data!.id}/${type === 'EXAM' ? 'exam' : 'interview'}`
  }
  const exam = type === 'EXAM'
  const rules: [string, string][] = exam
    ? [
        ['Length', '20 minutes, timer on screen'],
        ['Questions', '10 multiple choice and 1 short task'],
        ['Pass mark', '70 out of 100 adds a verified skill badge'],
        ['Retakes', 'One attempt every 30 days. A score stays valid for 12 months'],
        ['Recorded', 'Your answers, time per question, tab switches and pastes'],
        ['Who sees it', 'Only you and the MIYO desk, unless you choose to show it'],
      ]
    : [
        ['Length', 'About 15 minutes; 30 seconds to think and up to 2 minutes per answer'],
        ['Questions', '4 about your work and 1 follow-up on your second answer'],
        ['Retakes', 'One attempt every 14 days. A score stays valid for 12 months'],
        ['Recorded', 'Video of your answers and tab switches'],
        ['Who sees it', 'Only you and the MIYO desk, unless you choose to show it'],
      ]
  const panel = 'rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]'
  return (
    <div className="flex flex-col gap-lg">
      <header>
        <p className="text-label-md text-text-secondary">Before you start</p>
        <h1 className="mt-xs font-heading text-h1 text-primary">{title}</h1>
        <p className="mt-sm text-body-md text-text-secondary">
          {exam
            ? 'Set aside 20 minutes somewhere quiet. The timer starts when you press Start now and keeps running if you leave.'
            : 'Five questions about your work, answered on video. About 15 minutes. Scored by AI from your answers. You can ask for a human review of the score.'}
        </p>
      </header>
      <section className={panel} aria-labelledby="rules-h">
        <h2 id="rules-h" className="mb-md font-heading text-title-lg text-primary">
          Rules and time
        </h2>
        <DefList items={rules} />
      </section>
      <section className={panel} aria-labelledby="device-h">
        <h2 id="device-h" className="mb-md font-heading text-title-lg text-primary">
          Your device
        </h2>
        {exam ? (
          <ul className="space-y-sm text-body-md text-on-surface">
            <li>Keyboard works throughout: arrow keys pick an answer, Tab moves between controls.</li>
            <li>
              Answers save as you go. If the connection drops, they are kept on this device and sent later.
            </li>
          </ul>
        ) : (
          <div className="flex flex-col gap-md sm:flex-row sm:items-center">
            <video
              ref={video}
              muted
              playsInline
              className="aspect-video w-full rounded-lg bg-deep-navy object-cover sm:w-40"
              aria-label="Camera check"
            />
            <p
              className={
                cam === 'ok'
                  ? 'font-semibold text-success'
                  : cam === 'fail'
                    ? 'text-on-surface'
                    : 'text-text-secondary'
              }
              role="status"
            >
              {cam === 'ok'
                ? 'Camera and microphone working'
                : cam === 'fail'
                  ? 'Camera unavailable. You can answer in text instead; the score card will say so.'
                  : 'Checking camera'}
            </p>
          </div>
        )}
      </section>
      <section className={panel} aria-labelledby="adjust-h">
        <h2 id="adjust-h" className="font-heading text-title-lg text-primary">
          Adjustments
        </h2>
        <p className="mt-xs text-body-md text-on-surface">
          {exam
            ? 'Need more time or another format? Write to beta@miyoglobal.com before you start and the MIYO desk will sort it out with you.'
            : 'If recording does not work for you, each question has an option to answer in text. For anything else, write to beta@miyoglobal.com before you start.'}
        </p>
      </section>
      <section className={panel} aria-labelledby="consent-h">
        <h2 id="consent-h" className="font-heading text-title-lg text-primary">
          Consent
        </h2>
        <Checkbox
          label="I understand AI will score this and I can ask for a human review."
          checked={ok}
          onChange={(e) => setOk(e.target.checked)}
        />
        {err && <Banner tone="danger">{err}</Banner>}
        <Button
          variant="accent"
          size="lg"
          full
          className="mt-md"
          disabled={!ok}
          loading={busy}
          onClick={start}
        >
          Start now
        </Button>
      </section>
    </div>
  )
}
