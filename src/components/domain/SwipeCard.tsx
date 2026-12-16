'use client'

import { useState } from 'react'
import { PayBandChip, SkillBadge } from '@/components/ui/Chips'
import { cn } from '@/lib/cn'
import { noticeLabel } from '@/lib/sample-people'
import type { DeckCard } from '@/lib/views'
import { VideoPlayer, type PlayerHandle } from './VideoPlayer'
import { useSwipe } from './useSwipe'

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

/** The word that appears while a card is being dragged. Decorative: the buttons say the same thing. */
export function SwipeStamp({ dx, left, right }: { dx: number; left: string; right: string }) {
  if (Math.abs(dx) < 20) return null
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute top-lg z-20 rounded bg-primary px-lg py-sm text-label-lg text-on-primary',
        dx < 0 ? 'left-lg' : 'right-lg',
      )}
    >
      {dx < 0 ? left : right}
    </span>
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
  textFirst = false,
  onMediaRetry,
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
  /** Shows the words of the pitch instead of the video. Same information, same actions. */
  textFirst?: boolean
  onMediaRetry?: () => void
  footer?: React.ReactNode
}) {
  const { bind, style, dx } = useSwipe(onPass ?? (() => {}), onShortlist ?? (() => {}), top && draggable)
  const [more, setMore] = useState(false)
  const verified = card.skills.filter((s) => s.verifiedBy !== 'NONE')
  const best = card.scores.reduce<null | (typeof card.scores)[number]>(
    (a, b) => (!a || b.score > a.score ? b : a),
    null,
  )
  return (
    <article
      data-testid="swipe-card"
      data-candidate={card.candidateId}
      aria-label={`${card.displayName}, ${card.title}`}
      className={cn(
        'relative w-full select-none overflow-hidden rounded-lg border border-outline bg-surface-card',
        top ? 'shadow-deck' : '',
        draggable && 'cursor-grab active:cursor-grabbing',
      )}
      style={top ? style : undefined}
      {...(top && draggable ? bind() : {})}
    >
      {top && <SwipeStamp dx={dx} left="Pass" right="Shortlist" />}
      <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        {textFirst ? (
          <div className="bg-surface-container p-lg sm:p-xl">
            <h3 className="text-label-lg text-text-secondary">What they say</h3>
            <p className="mt-sm whitespace-pre-line text-body-md text-on-surface">
              {card.pitch?.transcript || 'No transcript yet.'}
            </p>
          </div>
        ) : (
          <VideoPlayer
            src={card.pitch?.videoUrl ?? null}
            poster={card.pitch?.posterUrl}
            captionsVtt={card.pitch?.captionsVtt}
            durationSec={card.pitch?.durationSec}
            hasAudio={card.pitch?.hasAudio}
            sample={card.pitch?.sample}
            watermark={watermark}
            onReady={onPlayer}
            onRetry={onMediaRetry}
            transcriptFallback={card.pitch?.transcript}
            aspect="aspect-square max-h-[46vh] w-full md:aspect-auto md:h-full md:max-h-none md:min-h-[420px]"
            className="rounded-none"
          />
        )}
        <div className="flex min-w-0 flex-col gap-md border-t-[3px] border-brand-gold p-lg sm:p-xl md:border-l md:border-t-0 md:border-outline">
          <div>
            <h2 className="font-headline text-headline-lg-mobile text-primary sm:text-[30px] sm:leading-[36px]">
              {onOpen ? (
                <button type="button" onClick={onOpen} className="text-left hover:underline">
                  {card.displayName}
                </button>
              ) : (
                card.displayName
              )}
            </h2>
            <p className="text-body-md text-on-surface">{card.title}</p>
            <p className="text-body-sm text-text-secondary">
              {card.city} · {card.years} years · {noticeLabel(card.noticeDays)}
            </p>
          </div>
          {card.pullQuote && (
            <blockquote className="font-headline text-[20px] leading-[27px] text-primary">
              &ldquo;{card.pullQuote}&rdquo;
            </blockquote>
          )}
          {card.interested && (
            <p className="rounded bg-gold-container px-md py-sm text-body-sm text-on-gold-container">
              Interested in this role
              {card.sharesNow
                ? '. Agreed to share contact details if you ask.'
                : '. Will still be asked first.'}
            </p>
          )}
          {card.fit.why.length > 0 && (
            <div>
              <h3 className="text-label-lg text-on-surface">
                Why they fit{' '}
                <span data-testid="fit-score" className="font-mono text-mono-md text-text-secondary">
                  {card.fit.total}% Fit
                </span>
              </h3>
              <ul className="mt-xs list-disc pl-lg text-body-sm text-on-surface">
                {card.fit.why.slice(0, 3).map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-sm">
            <PayBandChip band={card.fit.band} />
            {verified.slice(0, more ? undefined : 2).map((s) => (
              <SkillBadge key={s.name} name={s.name} source={skillSource(s)} />
            ))}
            {verified.length > 2 && (
              <button
                type="button"
                aria-expanded={more}
                onClick={() => setMore((x) => !x)}
                className="text-label-md text-primary underline underline-offset-4"
              >
                {more ? 'Fewer skills' : `${verified.length - 2} more checked skills`}
              </button>
            )}
          </div>
          {best && (
            <p className="text-body-sm text-text-secondary">
              {best.type === 'INTERVIEW' ? 'Practice interview' : 'Skill exam'} {best.score}/100, simulated
              score{best.reviewed ? ', checked by a person' : ''}
            </p>
          )}
        </div>
      </div>
      {footer && <div className="border-t border-outline bg-surface-card p-md sm:p-lg">{footer}</div>}
    </article>
  )
}
