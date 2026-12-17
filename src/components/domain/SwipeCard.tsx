'use client'

import { useState } from 'react'
import { ArrowUpRight, Check } from '@/components/icons'
import { Chip, PayBandChip, SkillBadge } from '@/components/ui/Chips'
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
  position,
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
  /** Where this profile sits in the deck, for example "1 of 7". */
  position?: string
}) {
  const { bind, style, dx } = useSwipe(onPass ?? (() => {}), onShortlist ?? (() => {}), top && draggable)
  const [more, setMore] = useState(false)
  const verified = card.skills.filter((s) => s.verifiedBy !== 'NONE')
  const best = card.scores.reduce<null | (typeof card.scores)[number]>(
    (a, b) => (!a || b.score > a.score ? b : a),
    null,
  )
  const sample = !!card.pitch?.sample
  const latest = card.experiences.find((e) => e.kind === 'JOB') ?? card.experiences[0]
  const facts: [string, React.ReactNode][] = [
    ['Pay fit', <PayBandChip key="band" band={card.fit.band} />],
    ['Relevant experience', latest ? `${latest.title}, ${latest.orgDescriptor}` : `${card.years} years`],
  ]
  return (
    <article
      data-testid="swipe-card"
      data-candidate={card.candidateId}
      aria-label={`${card.displayName}, ${card.title}`}
      className={cn(
        'relative grid w-full select-none gap-md rounded-xl border border-outline bg-surface-card p-md sm:gap-xl sm:p-lg',
        // Phones: media, who they are, then the decision, then the evidence. Wider: media beside the rest.
        textFirst
          ? "[grid-template-areas:'head'_'actions'_'detail'] md:[grid-template-areas:'head'_'detail'_'actions']"
          : "[grid-template-areas:'media'_'head'_'actions'_'detail'] md:grid-cols-[minmax(0,0.91fr)_minmax(0,1.15fr)] md:grid-rows-[auto_1fr_auto] md:gap-x-2xl md:gap-y-lg md:[grid-template-areas:'media_head'_'media_detail'_'media_actions']",
        top ? 'shadow-deck' : '',
        draggable && 'cursor-grab active:cursor-grabbing',
      )}
      style={top ? style : undefined}
      {...(top && draggable ? bind() : {})}
    >
      {top && <SwipeStamp dx={dx} left="Pass" right="Shortlist" />}
      {!textFirst && (
        <div className="min-w-0 [grid-area:media]">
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
            cover
            overlay={
              <>
                <p className="font-heading text-title-lg">{card.displayName}</p>
                <p className="text-body-sm text-navy-100">{card.title}</p>
              </>
            }
            aspect="h-[clamp(210px,29vh,300px)] w-full md:h-full md:min-h-[465px]"
            className="rounded-lg md:rounded-2xl"
          />
        </div>
      )}
      <div className="min-w-0 [grid-area:head] md:pt-xs">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="flex flex-wrap items-center gap-sm">
            {sample && <Chip>Sample deck</Chip>}
            {position && <span className="tabular text-label-sm text-text-secondary">{position}</span>}
          </div>
          {onOpen && (
            <button
              type="button"
              onClick={onOpen}
              className="-my-sm inline-flex min-h-[44px] items-center gap-xs rounded-[10px] px-sm text-label-md text-primary hover:bg-surface-container"
            >
              Full profile <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden />
            </button>
          )}
        </div>
        <h2 className="mt-sm font-heading text-h2 text-primary">{card.displayName}</h2>
        <p className="text-body-md text-on-surface">{card.title}</p>
        <p className="text-body-sm text-text-secondary">
          {card.city} · {card.years} years · {noticeLabel(card.noticeDays)}
        </p>
        {card.pullQuote && (
          <blockquote className="mt-md font-heading text-quote text-primary">
            &ldquo;{card.pullQuote}&rdquo;
          </blockquote>
        )}
        {textFirst && (
          <div className="mt-md rounded-lg bg-surface p-lg">
            <h3 className="text-label-md text-text-secondary">What they say</h3>
            <p className="mt-sm whitespace-pre-line text-body-md text-on-surface">
              {card.pitch?.transcript || 'No transcript yet.'}
            </p>
          </div>
        )}
        {card.interested && (
          <p className="mt-md rounded-md bg-gold-container px-md py-sm text-body-sm text-on-gold-container">
            Interested in this role
            {card.sharesNow
              ? '. Agreed to share contact details if you ask.'
              : '. Will still be asked first.'}
          </p>
        )}
        {verified.length > 0 && (
          <div className="mt-md flex flex-wrap items-center gap-sm">
            {verified.slice(0, more ? undefined : 3).map((s) => (
              <SkillBadge key={s.name} name={s.name} source={skillSource(s)} />
            ))}
            {verified.length > 3 && (
              <button
                type="button"
                aria-expanded={more}
                onClick={() => setMore((x) => !x)}
                className="min-h-[32px] rounded-full px-sm text-label-sm font-semibold text-primary hover:bg-surface-container"
              >
                {more ? 'Fewer skills' : `${verified.length - 3} more checked skills`}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="min-w-0 [grid-area:detail]">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-xl gap-y-sm border-y border-outline py-md">
          {facts.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-label-sm text-text-secondary">{k}</dt>
              <dd className="mt-xs text-body-sm font-semibold text-on-surface">{v}</dd>
            </div>
          ))}
        </dl>
        {card.fit.why.length > 0 && (
          <div className="mt-md">
            <h3 className="flex flex-wrap items-baseline gap-x-sm text-label-md text-on-surface">
              Why they fit{' '}
              <span data-testid="fit-score" className="tabular text-label-sm text-text-secondary">
                {card.fit.total}% Fit
              </span>
            </h3>
            <ul className="mt-xs space-y-xs text-body-sm text-on-surface">
              {card.fit.why.slice(0, 3).map((w) => (
                <li key={w} className="flex items-start gap-sm">
                  <Check size={16} strokeWidth={2.2} className="mt-[3px] shrink-0 text-success" aria-hidden />
                  {w}
                </li>
              ))}
            </ul>
          </div>
        )}
        {best && (
          <p className="mt-sm text-label-sm text-text-secondary">
            {best.type === 'INTERVIEW' ? 'Practice interview' : 'Skill exam'} {best.score}/100, simulated
            score{best.reviewed ? ', checked by a person' : ''}
          </p>
        )}
      </div>
      {footer && <div className="min-w-0 [grid-area:actions]">{footer}</div>}
    </article>
  )
}
