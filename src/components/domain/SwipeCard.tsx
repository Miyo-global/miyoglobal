'use client'

import { useState } from 'react'
import { PayBandChip, SkillBadge, Chip } from '@/components/ui/Chips'
import { cn } from '@/lib/cn'
import type { DeckCard } from '@/lib/views'
import { VideoPlayer, type PlayerHandle } from './VideoPlayer'
import { useSwipe } from './useSwipe'

const durLabel = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function skillSource(s: { verifiedBy: string; source?: string }) {
  return (
    s.source ??
    (s.verifiedBy === 'DESK'
      ? 'Checked by MIYO desk'
      : s.verifiedBy === 'CERT'
        ? 'Certificate checked by MIYO desk'
        : undefined)
  )
}

/** Company deck card (DESIGN_SYSTEM §7.4). Drag left = pass, drag right = shortlist. Request is never a gesture. */
export function SwipeCard({
  card,
  watermark,
  onPass,
  onShortlist,
  onOpen,
  top = true,
  onPlayer,
  draggable = true,
}: {
  card: DeckCard
  watermark: string
  onPass?: () => void
  onShortlist?: () => void
  onOpen?: () => void
  top?: boolean
  onPlayer?: (h: PlayerHandle) => void
  draggable?: boolean
}) {
  const { bind, style, dx } = useSwipe(onPass ?? (() => {}), onShortlist ?? (() => {}), top && draggable)
  const verified = card.skills.filter((s) => s.verifiedBy !== 'NONE')
  const shown = verified.slice(0, 3)
  const best = card.scores.reduce<null | (typeof card.scores)[number]>(
    (a, b) => (!a || b.score > a.score ? b : a),
    null,
  )
  const [expanded] = useState(false)
  void expanded
  return (
    <article
      data-testid="swipe-card"
      data-candidate={card.candidateId}
      aria-label={`${card.displayName}, ${card.title}`}
      className={cn(
        'relative w-full max-w-[420px] select-none rounded-xl border border-stone-200 bg-white',
        top ? 'shadow-3' : 'shadow-1',
      )}
      style={top ? style : undefined}
      {...(top && draggable ? bind() : {})}
    >
      {top && dx < -20 && (
        <span
          className="pointer-events-none absolute left-5 top-24 z-20 -rotate-12 rounded-md border-2 border-stone-700 px-3 py-1 font-mono text-h3 text-stone-700"
          aria-hidden
        >
          PASS
        </span>
      )}
      {top && dx > 20 && (
        <span
          className="pointer-events-none absolute right-5 top-24 z-20 rotate-12 rounded-md border-2 border-navy-900 px-3 py-1 font-mono text-h3 text-navy-900"
          aria-hidden
        >
          SHORTLIST
        </span>
      )}
      <div className="relative">
        <VideoPlayer
          src={card.pitch?.videoUrl ?? null}
          poster={card.pitch?.posterUrl}
          captionsVtt={card.pitch?.captionsVtt}
          durationSec={card.pitch?.durationSec}
          watermark={watermark}
          autoPlayMuted={top}
          onReady={onPlayer}
          transcriptFallback={card.pitch?.transcript}
          aspect="aspect-[9/16] max-h-[52vh] sm:max-h-none sm:aspect-[4/5] sm:h-[300px] w-full"
          className="rounded-b-none"
        />
        {card.pitch && (
          <span className="absolute left-3 top-3 rounded-full bg-navy-950/70 px-2 py-0.5 font-mono text-[12px] text-white">
            {durLabel(card.pitch.durationSec)}
          </span>
        )}
        <span
          data-testid="fit-score"
          title="Fit score for this role"
          className="absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 font-mono text-body text-white"
          style={{ boxShadow: '0 0 0 1.5px rgb(var(--gold-500))' }}
        >
          {card.fit.total}
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpen}
              className="text-left font-serif text-[22px] font-semibold leading-7 text-navy-900 hover:underline"
            >
              {card.displayName}
            </button>
            {card.interested && (
              <span className="inline-flex h-6 items-center rounded-sm border border-gold-600 px-2 text-label text-gold-700">
                Interested in this role
              </span>
            )}
          </div>
          <p className="text-body-sm text-stone-600">
            {card.title} · {card.city}
          </p>
        </div>
        {card.pullQuote && (
          <p className="line-clamp-2 border-l-2 border-gold-500 pl-3 text-body-lg text-stone-800">
            {card.pullQuote}
          </p>
        )}
        <div className="flex flex-wrap gap-1.5">
          <PayBandChip band={card.fit.band} />
          <Chip>{card.noticeDays === 0 ? 'Immediate joiner' : `${card.noticeDays} days notice`}</Chip>
          <Chip>{card.years} yrs</Chip>
          {shown.map((s) => (
            <SkillBadge key={s.name} name={s.name} source={skillSource(s)} />
          ))}
          {verified.length > 3 && <Chip>+{verified.length - 3}</Chip>}
          {best && (
            <Chip title={`Scored by AI${best.reviewed ? ' · Reviewed by MIYO' : ''}`}>
              {best.type === 'INTERVIEW' ? 'Interview' : best.label.replace(' exam', '')}{' '}
              <span className="font-mono">{best.score}</span>
            </Chip>
          )}
        </div>
        {card.fit.why.length > 0 && <p className="text-body-sm text-stone-600">{card.fit.why.join(' · ')}</p>}
      </div>
    </article>
  )
}
