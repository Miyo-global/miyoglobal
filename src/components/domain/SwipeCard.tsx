'use client'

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

export function SwipeCard({
  card,
  watermark,
  onPass,
  onShortlist,
  onOpen,
  top = true,
  onPlayer,
  draggable = true,
  footer,
}: {
  card: DeckCard
  watermark: string
  onPass?: () => void
  onShortlist?: () => void
  onOpen?: () => void
  top?: boolean
  onPlayer?: (h: PlayerHandle) => void
  draggable?: boolean
  footer?: React.ReactNode
}) {
  const { bind, style, dx } = useSwipe(onPass ?? (() => {}), onShortlist ?? (() => {}), top && draggable)
  const verified = card.skills.filter((s) => s.verifiedBy !== 'NONE')
  const shown = verified.slice(0, 3)
  const best = card.scores.reduce<null | (typeof card.scores)[number]>(
    (a, b) => (!a || b.score > a.score ? b : a),
    null,
  )
  const first = verified[0]
  return (
    <article
      data-testid="swipe-card"
      data-candidate={card.candidateId}
      aria-label={`${card.displayName}, ${card.title}`}
      className={cn(
        'relative flex w-full select-none flex-col gap-lg rounded-lg border border-outline bg-surface-card p-lg sm:p-xl',
        top ? 'shadow' : 'shadow-1',
      )}
      style={top ? style : undefined}
      {...(top && draggable ? bind() : {})}
    >
      {top && dx < -20 && (
        <span
          className="pointer-events-none absolute left-5 top-24 z-20 -rotate-12 rounded border-2 border-on-surface px-md py-xs font-mono text-title-md text-on-surface"
          aria-hidden
        >
          PASS
        </span>
      )}
      {top && dx > 20 && (
        <span
          className="pointer-events-none absolute right-5 top-24 z-20 rotate-12 rounded border-2 border-primary px-md py-xs font-mono text-title-md text-primary"
          aria-hidden
        >
          SHORTLIST
        </span>
      )}
      <div className="flex items-start justify-between gap-md">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-sm">
            <button
              type="button"
              onClick={onOpen}
              className="text-left font-headline text-headline-md text-primary hover:underline"
            >
              {card.displayName}
            </button>
            {first && (
              <span className="rounded-sm bg-gold-container px-sm py-xs text-label-sm text-on-gold-container">
                Verified {first.name}
              </span>
            )}
            {card.interested && (
              <span className="rounded-sm border border-brand-gold px-sm py-xs text-label-sm text-primary">
                Interested in this role
              </span>
            )}
          </div>
          <p className="text-body-sm text-text-secondary">
            {card.title} · {card.city} · {card.years} yrs experience
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div data-testid="fit-score" className="font-mono text-mono-lg tabular-nums text-success">
            {card.fit.total}% Fit
          </div>
          {best && (
            <div
              className="text-label-sm text-text-secondary"
              title={`Scored by AI${best.reviewed ? ' · Reviewed by MIYO' : ''}`}
            >
              {best.type === 'INTERVIEW' ? 'Interview' : 'Exam'}: {best.score}/100
            </div>
          )}
        </div>
      </div>
      <div className="overflow-hidden rounded-md border border-outline bg-deep-navy">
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
            aspect="aspect-video max-h-[52vh] w-full sm:h-72 sm:aspect-auto"
            className="rounded-none"
          />
        </div>
        {(card.pitch || card.pullQuote) && (
          <div className="flex flex-col gap-xs p-lg text-on-deep-navy">
            {card.pitch && (
              <div className="flex justify-between font-mono text-mono-sm text-brand-gold">
                <span>60-second pitch · {durLabel(card.pitch.durationSec)}</span>
                {card.pitch.captionsVtt && <span>Captions on</span>}
              </div>
            )}
            {card.pullQuote && <p className="line-clamp-2 text-body-md">&ldquo;{card.pullQuote}&rdquo;</p>}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-sm">
        <PayBandChip band={card.fit.band} />
        <span className="rounded-sm bg-surface-container px-sm py-xs font-mono text-mono-sm">
          {card.noticeDays === 0 ? 'Immediate joiner' : `${card.noticeDays} days notice`}
        </span>
        {shown.map((s) => (
          <SkillBadge key={s.name} name={s.name} source={skillSource(s)} />
        ))}
        {verified.length > 3 && <Chip>+{verified.length - 3}</Chip>}
      </div>
      {card.fit.why.length > 0 && (
        <div className="flex flex-col gap-xs rounded-md border border-outline bg-surface p-md text-body-sm">
          <span className="text-label-md font-semibold text-primary">Why {card.fit.total}% Fit Score</span>
          <p className="text-text-secondary">{card.fit.why.map((w, i) => `${i + 1}. ${w}`).join(' ')}</p>
        </div>
      )}
      {footer}
    </article>
  )
}
