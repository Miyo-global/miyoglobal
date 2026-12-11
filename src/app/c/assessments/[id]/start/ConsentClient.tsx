'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Field'
import { Banner, Card, DefList } from '@/components/ui/Misc'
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
  return (
    <div className="space-y-4">
      <p className="text-label-sm tracking-wider uppercase text-text-secondary">Before you start</p>
      <h1 className="font-headline text-headline-lg-mobile text-primary">{title}</h1>
      {type === 'INTERVIEW' && (
        <p className="text-body-md text-on-surface">
          Five questions about your work, answered on video. About 15 minutes. Scored by AI from your answers.
          You can ask for a human review of the score.
        </p>
      )}
      <Card>
        <DefList
          items={
            type === 'EXAM'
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
          }
        />
      </Card>
      {type === 'INTERVIEW' && (
        <Card>
          <div className="flex items-center gap-4">
            <video
              ref={video}
              muted
              playsInline
              className="h-24 w-32 rounded bg-deep-navy object-cover"
              aria-label="Camera check"
            />
            <p className="text-body-md text-on-surface">
              {cam === 'ok'
                ? 'Camera and microphone working'
                : cam === 'fail'
                  ? 'Camera unavailable. You can answer in text instead; the score card will say so.'
                  : 'Checking camera'}
            </p>
          </div>
        </Card>
      )}
      <Checkbox
        label="I understand AI will score this and I can ask for a human review."
        checked={ok}
        onChange={(e) => setOk(e.target.checked)}
      />
      {err && <Banner tone="danger">{err}</Banner>}
      <Button variant="accent" size="lg" full disabled={!ok} loading={busy} onClick={start}>
        Start now
      </Button>
    </div>
  )
}
