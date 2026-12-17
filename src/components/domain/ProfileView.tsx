'use client'

import { useState } from 'react'
import { Download, Mail, Phone, Link as LinkIcon } from '@/components/icons'
import { Chip, SkillBadge, PayBandChip } from '@/components/ui/Chips'
import { Monogram } from '@/components/ui/Misc'
import { formatDate } from '@/lib/dates'
import { SKILL_LEVEL_LABEL } from '@/lib/types'
import type { CandidateView, FitView } from '@/lib/views'
import { VideoPlayer, type PlayerHandle } from './VideoPlayer'
import { ScoreCard } from './ScoreCard'
import { skillSource } from './SwipeCard'

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-outline pt-5">
      <h2 className="mb-2 text-title-md text-primary">{title}</h2>
      {children}
    </section>
  )
}

export function ProfileView({
  v,
  watermark,
  fit,
  worthAsking,
  aside,
  stacked,
}: {
  v: CandidateView
  watermark: string
  fit?: FitView | null
  worthAsking?: string[]
  aside?: React.ReactNode
  stacked?: boolean
}) {
  const [player, setPlayer] = useState<PlayerHandle | null>(null)
  const segments = v.pitch?.prompts ?? []
  const parts =
    v.pitch?.transcript.match(/[^.!?]+[.!?]+/g) ?? (v.pitch?.transcript ? [v.pitch.transcript] : [])
  return (
    <div className={stacked ? 'grid gap-6' : 'grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]'}>
      <div className="space-y-4">
        <VideoPlayer
          src={v.pitch?.videoUrl ?? null}
          poster={v.pitch?.posterUrl}
          captionsVtt={v.pitch?.captionsVtt}
          durationSec={v.pitch?.durationSec}
          watermark={watermark}
          onReady={setPlayer}
          transcriptFallback={v.pitch?.transcript}
        />
        {v.pitch && (
          <details className="rounded-md border border-outline bg-surface-card p-4" open>
            <summary className="cursor-pointer text-title-md text-primary">Transcript</summary>
            <ol className="mt-3 space-y-2">
              {parts.map((s, i) => {
                const total = v.pitch!.durationSec || 60
                const at = (total * i) / Math.max(1, parts.length)
                const seg = segments.find((p) => at >= p.startSec && at < p.endSec)
                return (
                  <li key={i} className="flex gap-3 text-body-sm">
                    <button
                      className="shrink-0 font-mono text-primary underline"
                      onClick={() => player?.seek(at)}
                      aria-label={`Play from ${fmt(at)}${seg ? `, ${seg.label}` : ''}`}
                    >
                      {fmt(at)}
                    </button>
                    <span className="text-on-surface">{s.trim()}</span>
                  </li>
                )
              })}
            </ol>
          </details>
        )}
      </div>
      <div className="min-w-0 space-y-5">
        <header className="flex items-start gap-4">
          <Monogram text={v.initial} size={56} />
          <div className="min-w-0">
            <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
              {v.displayName}
            </h1>
            <p className="text-body-md text-on-surface">
              {v.title} · {v.city} · {v.years} yrs ·{' '}
              {v.noticeDays === 0 ? 'Immediate joiner' : `${v.noticeDays} days notice`}
            </p>
            {v.headline && <p className="mt-1 text-body-lg text-on-surface">{v.headline}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {fit && <PayBandChip band={fit.band} />}
              {fit && (
                <Chip>
                  Fit <span className="font-mono">{fit.total}</span>
                </Chip>
              )}
              {v.payDisplay && <Chip>Expects {v.payDisplay}</Chip>}
              {!v.revealed && !v.payDisplay && <Chip>Pay: band only</Chip>}
            </div>
            {fit && fit.why.length > 0 && (
              <p className="mt-2 text-body-sm text-text-secondary">{fit.why.join(' · ')}</p>
            )}
          </div>
        </header>
        {aside}
        {v.contact ? (
          <section className="rounded-md border border-outline bg-surface-card p-4">
            <h2 className="mb-2 text-title-md text-primary">Contact</h2>
            <ul className="space-y-1.5 text-body-md">
              <li className="flex items-center gap-2">
                <Mail size={18} strokeWidth={1.5} className="text-text-secondary" aria-hidden />
                <a href={`mailto:${v.contact.email}`} className="text-primary underline">
                  {v.contact.email}
                </a>
              </li>
              {v.contact.phone && (
                <li className="flex items-center gap-2">
                  <Phone size={18} strokeWidth={1.5} className="text-text-secondary" aria-hidden />
                  <span className="font-mono">{v.contact.phone}</span>
                </li>
              )}
              {v.contact.linkedinUrl && (
                <li className="flex items-center gap-2">
                  <LinkIcon size={18} strokeWidth={1.5} className="text-text-secondary" aria-hidden />
                  <span className="break-all">{v.contact.linkedinUrl}</span>
                </li>
              )}
              {v.contact.portfolioUrl && (
                <li className="flex items-center gap-2">
                  <LinkIcon size={18} strokeWidth={1.5} className="text-text-secondary" aria-hidden />
                  <span className="break-all">{v.contact.portfolioUrl}</span>
                </li>
              )}
              {v.contact.resumeUrl && (
                <li className="flex items-center gap-2">
                  <Download size={18} strokeWidth={1.5} className="text-text-secondary" aria-hidden />
                  <a href={v.contact.resumeUrl} className="text-primary underline">
                    Download resume
                  </a>
                </li>
              )}
            </ul>
          </section>
        ) : (
          <p className="rounded-md border border-outline bg-surface-card p-4 text-body-sm text-on-surface">
            Name, contact details and employer names are shared when {v.firstName} accepts a match.
          </p>
        )}
        {worthAsking && worthAsking.length > 0 && (
          <Block title="Worth asking">
            <ul className="list-disc space-y-1 pl-5 text-body-md text-on-surface">
              {worthAsking.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </Block>
        )}
        {v.whatIBring && (
          <Block title="What I bring">
            <p className="max-w-prose text-body-md text-on-surface">{v.whatIBring}</p>
          </Block>
        )}
        {v.projectProud && (
          <Block title="A project I'm proud of">
            <p className="max-w-prose text-body-md text-on-surface">{v.projectProud}</p>
          </Block>
        )}
        {v.myJourney && (
          <Block title="My journey">
            <p className="max-w-prose text-body-md text-on-surface">{v.myJourney}</p>
          </Block>
        )}
        <Block title="Skills">
          <ul className="flex flex-wrap gap-2">
            {v.skills.map((s) => (
              <li key={s.name}>
                {s.verifiedBy !== 'NONE' ? (
                  <SkillBadge name={`${s.name} · ${SKILL_LEVEL_LABEL[s.level]}`} source={skillSource(s)} />
                ) : (
                  <Chip>
                    {s.name} · {SKILL_LEVEL_LABEL[s.level]}
                  </Chip>
                )}
              </li>
            ))}
          </ul>
        </Block>
        <Block title="Scores">
          {v.scores.length ? (
            <div className="grid gap-4 xl:grid-cols-2">
              {v.scores.map((s) => (
                <ScoreCard key={s.id} s={s} />
              ))}
            </div>
          ) : (
            <p className="text-body-md text-on-surface">No published scores yet.</p>
          )}
        </Block>
        <Block title="Experience">
          <ol className="space-y-3">
            {v.experiences.map((e, i) => (
              <li key={i} className="text-body-md">
                <p className="font-semibold text-on-surface">{e.title}</p>
                <p className="text-body-sm text-text-secondary">
                  {v.contact?.employers.find((x) => x.title === e.title)?.org ?? e.orgDescriptor} ·{' '}
                  {formatDate(e.start).slice(-8)} to {e.end ? formatDate(e.end).slice(-8) : 'now'}
                </p>
                {e.summary && <p className="text-body-sm text-on-surface">{e.summary}</p>}
              </li>
            ))}
            {!v.experiences.length && <p className="text-body-md text-on-surface">No experience added.</p>}
          </ol>
        </Block>
        {v.certificates.length > 0 && (
          <Block title="Certificates">
            <ul className="space-y-1 text-body-md text-on-surface">
              {v.certificates.map((c) => (
                <li key={c.name}>
                  {c.name} <span className="text-text-secondary">· {c.issuer}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>
    </div>
  )
}
