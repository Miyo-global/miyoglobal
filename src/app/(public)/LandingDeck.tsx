'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { SwipeStamp } from '@/components/domain/SwipeCard'
import { Portrait } from '@/components/domain/Portrait'
import { useSwipe } from '@/components/domain/useSwipe'
import { Button, LinkButton } from '@/components/ui/Button'
import { SAMPLE_DECK, noticeLabel, stop, type SamplePitch } from '@/lib/sample-people'

type Decision = { who: SamplePitch; saved: boolean }

function SampleCard({
  p,
  onPass,
  onSave,
  first,
}: {
  p: SamplePitch
  onPass: () => void
  onSave: () => void
  first: boolean
}) {
  const { bind, style, dx } = useSwipe(onPass, onSave)
  return (
    <article
      data-testid="landing-deck-card"
      aria-label={`${p.name}, ${p.title}`}
      style={style}
      {...bind()}
      className="relative cursor-grab select-none overflow-hidden rounded-2xl border border-outline bg-surface-card shadow-deck active:cursor-grabbing"
    >
      <SwipeStamp dx={dx} left="Pass" right="Shortlist" />
      <div className="h-[clamp(240px,38vh,340px)] overflow-hidden bg-surface-container">
        <Portrait
          src={p.portrait}
          size={560}
          sizes="(min-width: 1024px) 460px, 100vw"
          priority={first}
          className="size-full object-[50%_18%]"
        />
      </div>
      <div className="flex flex-col gap-md p-lg sm:p-xl">
        <div>
          <h3 className="font-heading text-[1.75rem] font-bold leading-tight tracking-[-0.03em] text-primary">
            {p.name}
          </h3>
          <p className="mt-xs text-body-md text-on-surface">{p.title}</p>
          <p className="text-body-sm text-text-secondary">
            {p.city} · {p.years} years · {noticeLabel(p.noticeDays)}
          </p>
        </div>
        <blockquote className="min-h-[4.2em] font-heading text-quote text-primary">
          &ldquo;{p.quote}&rdquo;
        </blockquote>
      </div>
    </article>
  )
}

/** A taste of the deck with fictional people. Decisions live in this page only and are never sent anywhere. */
export function LandingDeck() {
  const [done, setDone] = useState<Decision[]>([])
  const [said, setSaid] = useState('')
  const total = SAMPLE_DECK.length
  const who = SAMPLE_DECK[done.length]
  const saved = done.filter((d) => d.saved).map((d) => d.who)

  const decide = (save: boolean) => {
    if (!who) return
    const next = SAMPLE_DECK[done.length + 1]
    setDone((d) => [...d, { who, saved: save }])
    setSaid(
      `${stop(`${save ? 'Shortlisted' : 'Passed on'} ${who.name}`)} ${next ? `Next: ${next.name}, ${next.title}.` : 'That was the last one.'}`,
    )
  }
  const undo = () => {
    const last = done.at(-1)
    if (!last) return
    setDone((d) => d.slice(0, -1))
    setSaid(`${last.who.name} is back.`)
  }

  const nextPortrait = SAMPLE_DECK[done.length + 1]?.portrait
  useEffect(() => {
    if (!nextPortrait || !done.length) return
    const img = new window.Image()
    img.src = `/_next/image?url=${encodeURIComponent(nextPortrait)}&w=640&q=75`
  }, [nextPortrait, done.length])

  return (
    <div
      role="region"
      aria-label="Sample pitches. Use the buttons, swipe, or press the left and right arrow keys."
      tabIndex={0}
      data-testid="landing-deck"
      onKeyDown={(e) => {
        if (e.repeat || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        decide(e.key === 'ArrowRight')
      }}
      className="rounded-lg"
    >
      <div className="mb-md flex items-baseline justify-between text-body-sm text-text-secondary">
        <span className="text-label-lg text-on-surface">Sample pitches</span>
        <span className="tabular">{who ? `${done.length + 1} / ${total}` : `${total} / ${total}`}</span>
      </div>
      {who ? (
        <>
          <SampleCard
            key={who.key}
            p={who}
            first={!done.length}
            onPass={() => decide(false)}
            onSave={() => decide(true)}
          />
          <div className="mt-lg grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-xs sm:gap-sm [&>button]:px-md sm:[&>button]:px-xl">
            <Button variant="secondary" size="lg" onClick={() => decide(false)}>
              Pass
            </Button>
            <Button variant="ghost" size="lg" disabled={!done.length} onClick={undo}>
              Undo
            </Button>
            <Button size="lg" onClick={() => decide(true)}>
              Shortlist
            </Button>
          </div>
        </>
      ) : (
        <div
          data-testid="landing-deck-end"
          className="rounded-2xl border border-outline bg-surface-card p-5 sm:p-[26px]"
        >
          <h3 className="font-heading text-h2 text-primary">
            {saved.length ? `You shortlisted ${saved.length}` : 'You passed on everyone'}
          </h3>
          {saved.length > 0 && (
            <ul className="mt-md max-h-[280px] divide-y divide-outline overflow-y-auto">
              {saved.map((p) => (
                <li key={p.key} className="flex items-center gap-md py-sm">
                  <Portrait src={p.portrait} size={44} className="rounded-md" />
                  <span className="text-body-sm">
                    <span className="block font-semibold text-on-surface">{p.name}</span>
                    <span className="text-text-secondary">{p.title}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-md text-body-md text-on-surface">
            With MIYO Select our recruiters do this part, then call each person before you see them.
          </p>
          <div className="mt-lg flex flex-wrap gap-sm">
            <LinkButton href="/login?next=/r/select" variant="accent">
              Start a hiring brief
            </LinkButton>
            <Button variant="secondary" onClick={undo}>
              Undo
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setDone([])
                setSaid('Sample restarted.')
              }}
            >
              Start again
            </Button>
          </div>
        </div>
      )}
      <p className="mt-md text-body-sm text-text-secondary">
        Fictional people, AI-generated portraits. Free to explore, nothing is sent.
        {who && saved.length > 0 && ` ${saved.length} shortlisted.`}{' '}
        <Link href="/login?next=/r/home" className="text-primary underline">
          Try the full demo
        </Link>
      </p>
      <p className="sr-only" aria-live="polite" data-testid="landing-deck-said">
        {said}
      </p>
    </div>
  )
}
