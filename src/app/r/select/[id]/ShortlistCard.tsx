'use client'

import Link from 'next/link'
import { useState } from 'react'
import { VideoPlayer } from '@/components/domain/VideoPlayer'
import { ScoreCard } from '@/components/domain/ScoreCard'
import { Button } from '@/components/ui/Button'
import { Chip, SkillBadge } from '@/components/ui/Chips'
import { Field, Textarea } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import type { CandidateView } from '@/lib/views'

type E = {
  id: string
  rank: number
  score: number
  whyPicked: string
  strengths: string[]
  worthAsking: string[]
  decision: string
  passReason: string | null
  matchId: string | null
}

export function ShortlistCard({
  entry: e,
  v,
  watermark,
  closed,
}: {
  entry: E
  v: CandidateView
  watermark: string
  closed: boolean
}) {
  const [pass, setPass] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const decide = async (decision: 'INTERVIEW' | 'PASS') => {
    setBusy(decision)
    setErr(null)
    const r = await api<{ matchId: string | null }>(`/api/select/candidates/${e.id}/decide`, {
      json: { decision, reason: decision === 'PASS' ? reason : undefined },
    })
    setBusy(null)
    if (r.error) {
      if (decision === 'PASS') return setErr(r.error.message)
      return setErr(r.error.message)
    }
    if (decision === 'INTERVIEW' && r.data?.matchId) {
      flashNext(
        `${v.displayName} is in your matches. The MIYO desk will book the interview from your availability.`,
      )
      window.location.href = `/r/matches/${r.data.matchId}`
      return
    }
    window.location.reload()
  }
  return (
    <Card testId="shortlist-card" className="border-brand-gold">
      <div className="grid gap-5 md:grid-cols-[220px_1fr]">
        <VideoPlayer
          src={v.pitch?.videoUrl ?? null}
          poster={v.pitch?.posterUrl}
          captionsVtt={v.pitch?.captionsVtt}
          durationSec={v.pitch?.durationSec}
          watermark={watermark}
          transcriptFallback={v.pitch?.transcript}
        />
        <div className="min-w-0 space-y-3">
          <p className="font-mono text-mono-sm uppercase text-on-gold-container">#{e.rank} ranked</p>
          <div className="flex flex-wrap items-baseline justify-between gap-md">
            <h3 className="font-headline text-headline-md text-primary">{v.displayName}</h3>
            <span className="font-mono text-mono-md text-success">Score {e.score}</span>
          </div>
          <p className="text-body-sm text-text-secondary">
            {v.title} · {v.city} · {v.years} yrs · {v.noticeDays} days notice
          </p>
          <p className="border-l-2 border-brand-gold pl-3 text-body-md text-on-surface">{e.whyPicked}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-label-md text-on-surface">Strengths</p>
              <ul className="mt-1 list-disc pl-5 text-body-sm text-on-surface">
                {e.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-label-md text-on-surface">Worth asking about</p>
              <ul className="mt-1 list-disc pl-5 text-body-sm text-on-surface">
                {e.worthAsking.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {v.skills.map((s) =>
              s.verifiedBy !== 'NONE' ? (
                <SkillBadge key={s.name} name={s.name} source={s.source} />
              ) : (
                <Chip key={s.name}>{s.name}</Chip>
              ),
            )}
          </div>
          {v.scores[0] && <ScoreCard s={v.scores[0]} compact />}
          {e.decision === 'PENDING' && !closed ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="accent" loading={busy === 'INTERVIEW'} onClick={() => decide('INTERVIEW')}>
                Interview
              </Button>
              <Button variant="secondary" onClick={() => setPass(true)}>
                Pass
              </Button>
            </div>
          ) : e.decision === 'INTERVIEW' ? (
            <p className="text-body-sm text-success">
              Picked for interview.{' '}
              {e.matchId && (
                <Link href={`/r/matches/${e.matchId}`} className="text-primary underline">
                  Open the chat
                </Link>
              )}
            </p>
          ) : e.decision === 'PASS' ? (
            <p className="text-body-sm text-text-secondary">Passed: {e.passReason}</p>
          ) : null}
        </div>
      </div>
      <Sheet
        open={pass}
        onOpenChange={setPass}
        title={`Pass on ${v.displayName}?`}
        description="Tell the desk why. It helps the next shortlist."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPass(false)}>
              Cancel
            </Button>
            <Button variant="danger-solid" loading={busy === 'PASS'} onClick={() => decide('PASS')}>
              Pass
            </Button>
          </>
        }
      >
        <Field label="Reason" error={err}>
          {(p) => <Textarea {...p} value={reason} onChange={(ev) => setReason(ev.target.value)} rows={3} />}
        </Field>
      </Sheet>
    </Card>
  )
}
