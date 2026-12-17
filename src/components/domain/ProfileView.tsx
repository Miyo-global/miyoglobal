'use client'

import { useState } from 'react'
import { Download, Lock, LockOpen, Mail, Phone, Link as LinkIcon } from '@/components/icons'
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
    <section className="border-t border-outline pt-lg">
      <h2 className="mb-sm font-heading text-title-lg text-primary">{title}</h2>
      {children}
    </section>
  )
}

/**
 * A candidate as a company sees them: pitch and work evidence first, then the private details, which are
 * either listed as hidden until the candidate accepts, or shown under their own heading once shared.
 */
export function ProfileView({
  v,
  watermark,
  fit,
  worthAsking,
  aside,
  stacked,
  nameAs: Name = 'h1',
}: {
  v: CandidateView
  watermark: string
  fit?: FitView | null
  worthAsking?: string[]
  aside?: React.ReactNode
  stacked?: boolean
  /** Heading level for the candidate's name, when the page already has its own h1. */
  nameAs?: 'h1' | 'h2'
}) {
  const [player, setPlayer] = useState<PlayerHandle | null>(null)
  const segments = v.pitch?.prompts ?? []
  const parts =
    v.pitch?.transcript.match(/[^.!?]+[.!?]+/g) ?? (v.pitch?.transcript ? [v.pitch.transcript] : [])
  return (
    <div
      className={
        stacked ? 'grid gap-xl' : 'grid gap-xl lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start'
      }
    >
      <div className="min-w-0 space-y-lg">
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
          <details className="rounded-xl border border-outline bg-surface-card p-lg" open>
            <summary className="cursor-pointer font-heading text-title-md text-primary">Transcript</summary>
            <ol className="mt-md space-y-sm">
              {parts.map((s, i) => {
                const total = v.pitch!.durationSec || 60
                const at = (total * i) / Math.max(1, parts.length)
                const seg = segments.find((p) => at >= p.startSec && at < p.endSec)
                return (
                  <li key={i} className="flex items-start gap-md text-body-sm">
                    <button
                      type="button"
                      className="tabular min-h-[32px] shrink-0 rounded-[8px] bg-surface-container px-sm text-label-sm font-semibold text-primary hover:bg-outline"
                      onClick={() => player?.seek(at)}
                      aria-label={`Play from ${fmt(at)}${seg ? `, ${seg.label}` : ''}`}
                    >
                      {fmt(at)}
                    </button>
                    <span className="pt-[5px] text-on-surface">{s.trim()}</span>
                  </li>
                )
              })}
            </ol>
          </details>
        )}
      </div>
      <div className="min-w-0 space-y-lg">
        <header className="flex items-start gap-lg">
          <Monogram text={v.initial} size={56} />
          <div className="min-w-0">
            <Name className="font-heading text-h1 text-primary">{v.displayName}</Name>
            <p className="mt-xs text-body-md text-on-surface">
              {v.title} · {v.city} · <span className="tabular">{v.years}</span> yrs ·{' '}
              {v.noticeDays === 0 ? 'Immediate joiner' : `${v.noticeDays} days notice`}
            </p>
            {v.headline && <p className="mt-sm text-body-lg text-on-surface">{v.headline}</p>}
            <div className="mt-md flex flex-wrap gap-sm">
              {fit && <PayBandChip band={fit.band} />}
              {fit && (
                <Chip>
                  Fit <span className="tabular">{fit.total}</span>
                </Chip>
              )}
              {v.payDisplay && <Chip>Expects {v.payDisplay}</Chip>}
              {!v.revealed && !v.payDisplay && <Chip>Pay: band only</Chip>}
            </div>
            {fit && fit.why.length > 0 && (
              <p className="mt-sm text-body-sm text-text-secondary">{fit.why.join(' · ')}</p>
            )}
          </div>
        </header>
        {v.pullQuote && (
          <blockquote className="border-l-[3px] border-brand-gold pl-lg font-heading text-quote text-primary">
            &ldquo;{v.pullQuote}&rdquo;
          </blockquote>
        )}
        {aside}
        {worthAsking && worthAsking.length > 0 && (
          <Block title="Worth asking">
            <ul className="list-disc space-y-xs pl-5 text-body-md text-on-surface">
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
        <Block title="Skills">
          <ul className="flex flex-wrap gap-sm">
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
            <div className="grid gap-lg">
              {v.scores.map((s) => (
                <ScoreCard key={s.id} s={s} />
              ))}
            </div>
          ) : (
            <p className="text-body-md text-on-surface">No published scores yet.</p>
          )}
        </Block>
        <Block title="Experience">
          <ol className="divide-y divide-outline">
            {v.experiences.map((e, i) => (
              <li key={i} className="py-md text-body-md first:pt-0">
                <p className="font-semibold text-on-surface">{e.title}</p>
                <p className="text-body-sm text-text-secondary">
                  {v.contact?.employers.find((x) => x.title === e.title)?.org ?? e.orgDescriptor} ·{' '}
                  {formatDate(e.start).slice(-8)} to {e.end ? formatDate(e.end).slice(-8) : 'now'}
                </p>
                {e.summary && <p className="mt-xs text-body-sm text-on-surface">{e.summary}</p>}
              </li>
            ))}
            {!v.experiences.length && <p className="text-body-md text-on-surface">No experience added.</p>}
          </ol>
        </Block>
        {v.myJourney && (
          <Block title="My journey">
            <p className="max-w-prose text-body-md text-on-surface">{v.myJourney}</p>
          </Block>
        )}
        {v.certificates.length > 0 && (
          <Block title="Certificates">
            <ul className="space-y-xs text-body-md text-on-surface">
              {v.certificates.map((c) => (
                <li key={c.name}>
                  {c.name} <span className="text-text-secondary">· {c.issuer}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}
        {v.contact ? (
          <section className="rounded-xl border border-success-border/70 bg-success-container/40 p-lg">
            <h2 className="flex items-center gap-sm font-heading text-title-lg text-primary">
              <LockOpen size={18} strokeWidth={1.8} aria-hidden /> Contact
            </h2>
            <p className="mt-xs text-body-sm text-text-secondary">Shared because {v.firstName} accepted.</p>
            <ul className="mt-md space-y-sm text-body-md">
              <li className="flex items-center gap-sm">
                <Mail size={18} strokeWidth={1.5} className="shrink-0 text-text-secondary" aria-hidden />
                <a href={`mailto:${v.contact.email}`} className="break-all text-primary underline">
                  {v.contact.email}
                </a>
              </li>
              {v.contact.phone && (
                <li className="flex items-center gap-sm">
                  <Phone size={18} strokeWidth={1.5} className="shrink-0 text-text-secondary" aria-hidden />
                  <span>{v.contact.phone}</span>
                </li>
              )}
              {v.contact.linkedinUrl && (
                <li className="flex items-center gap-sm">
                  <LinkIcon
                    size={18}
                    strokeWidth={1.5}
                    className="shrink-0 text-text-secondary"
                    aria-hidden
                  />
                  <span className="break-all">{v.contact.linkedinUrl}</span>
                </li>
              )}
              {v.contact.portfolioUrl && (
                <li className="flex items-center gap-sm">
                  <LinkIcon
                    size={18}
                    strokeWidth={1.5}
                    className="shrink-0 text-text-secondary"
                    aria-hidden
                  />
                  <span className="break-all">{v.contact.portfolioUrl}</span>
                </li>
              )}
              {v.contact.resumeUrl && (
                <li className="flex items-center gap-sm">
                  <Download
                    size={18}
                    strokeWidth={1.5}
                    className="shrink-0 text-text-secondary"
                    aria-hidden
                  />
                  <a href={v.contact.resumeUrl} className="text-primary underline">
                    Download resume
                  </a>
                </li>
              )}
            </ul>
          </section>
        ) : (
          <section className="rounded-xl border border-dashed border-outline-strong bg-surface p-lg">
            <h2 className="flex items-center gap-sm font-heading text-title-md text-primary">
              <Lock size={18} strokeWidth={1.8} aria-hidden /> Hidden until a match
            </h2>
            <p className="mt-xs text-body-sm text-on-surface">
              Name, contact details and employer names are shared when {v.firstName} accepts a match.
            </p>
          </section>
        )}
      </div>
    </div>
  )
}
