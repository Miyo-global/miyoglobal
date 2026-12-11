'use client'

import Link from 'next/link'
import { useCallback, useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Calendar,
  Check,
  Lock,
  Play,
  RotateCcw,
  Send,
  X,
} from '@/components/icons'
import { useSwipe } from '@/components/domain/useSwipe'

/** Fictional sample candidates for the landing page. Not real people and not seeded accounts. */
type Sample = {
  name: string
  skill: string
  title: string
  city: string
  years: number
  fit: number
  quote: string
  notice: string
  exam: string
  band: 'In-Band salary' | 'Stretch salary'
  time: string
  image: string
}

const SAMPLES: Sample[] = [
  {
    name: 'Ananya R.',
    skill: 'Verified React',
    title: 'Senior React Developer',
    city: 'Hyderabad',
    years: 6,
    fit: 92,
    quote: 'Led the checkout migration to React 18, cutting time-to-interactive by 38% across mobile web.',
    notice: '30 days notice',
    exam: 'React Exam: 91/100',
    band: 'In-Band salary',
    image: '/samples/ananya.svg',
    time: '0:42 / 1:00',
  },
  {
    name: 'Mohammed A.',
    skill: 'Verified Kubernetes',
    title: 'DevOps Engineer',
    city: 'Dubai',
    years: 7,
    fit: 88,
    quote: 'Moved 40 services to Kubernetes with zero-downtime deploys and cut cloud spend by a fifth.',
    notice: '60 days notice',
    exam: 'Kubernetes Exam: 87/100',
    band: 'In-Band salary',
    image: '/samples/mohammed.svg',
    time: '0:31 / 0:58',
  },
  {
    name: 'Priya S.',
    skill: 'Verified Python',
    title: 'Data Engineer',
    city: 'Bengaluru',
    years: 4,
    fit: 85,
    quote: 'Rebuilt our nightly pipelines in Airflow; reports now land by 6 a.m. instead of noon.',
    notice: '15 days notice',
    exam: 'Python Exam: 89/100',
    band: 'In-Band salary',
    image: '/samples/priya.svg',
    time: '0:18 / 0:55',
  },
  {
    name: 'Vikram N.',
    skill: 'Verified Java',
    title: 'Backend Engineer',
    city: 'Pune',
    years: 8,
    fit: 81,
    quote: 'Owned the payments ledger service at 2,000 transactions a second with no reconciliation gaps.',
    notice: '90 days notice',
    exam: 'Java Exam: 84/100',
    band: 'Stretch salary',
    image: '/samples/vikram.svg',
    time: '0:50 / 1:00',
  },
  {
    name: 'Zoya M.',
    skill: 'Verified Figma',
    title: 'Product Designer',
    city: 'Sharjah',
    years: 5,
    fit: 79,
    quote: 'Redesigned onboarding for a fintech app and lifted week-one activation from 41% to 58%.',
    notice: '30 days notice',
    exam: 'Design Task: 90/100',
    band: 'In-Band salary',
    image: '/samples/zoya.svg',
    time: '0:27 / 0:52',
  },
]

/** An illustrated, fictional portrait (static SVG), so no real person is shown. */
function Portrait({ s }: { s: Sample }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={s.image}
      alt={`Illustration for ${s.name}`}
      className="h-full w-full object-cover"
      draggable={false}
    />
  )
}

function CandidateCard({
  s,
  onDecide,
  top,
  depth,
}: {
  s: Sample
  onDecide: (dir: -1 | 1, label: string) => void
  top: boolean
  depth: number
}) {
  const { bind, style, dx, commit } = useSwipe(
    () => onDecide(-1, 'Passed'),
    () => onDecide(1, 'Shortlisted'),
    top,
  )
  const hint = Math.max(-1, Math.min(1, dx / 120))
  const stackStyle: React.CSSProperties = top
    ? style
    : {
        transform: `translateY(${depth * 12}px) scale(${1 - depth * 0.04})`,
        transition: 'transform 250ms cubic-bezier(0.2,0,0,1)',
      }
  return (
    <article
      {...(top ? bind() : {})}
      style={{ ...stackStyle, zIndex: 10 - depth }}
      aria-hidden={!top}
      data-testid={top ? 'landing-deck-card' : undefined}
      className="absolute inset-0 flex select-none flex-col gap-lg rounded-lg border border-outline bg-surface-card p-xl shadow-sm"
    >
      {top && hint !== 0 && (
        <span
          aria-hidden
          className={`pointer-events-none absolute top-[38%] z-10 rounded-sm border-2 bg-surface-card/90 px-md py-xs font-mono text-mono-md uppercase ${
            hint > 0
              ? 'left-10 -rotate-12 border-success text-success'
              : 'right-10 rotate-12 border-danger text-danger'
          }`}
          style={{ opacity: Math.abs(hint) }}
        >
          {hint > 0 ? 'Shortlist' : 'Pass'}
        </span>
      )}
      <div className="flex items-start justify-between gap-md">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-sm">
            <h3 className="text-title-lg text-primary">{s.name}</h3>
            <span className="inline-flex items-center gap-xs rounded-sm bg-gold-container px-sm py-xs text-label-sm text-on-gold-container">
              <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
              {s.skill}
            </span>
          </div>
          <p className="text-body-sm text-text-secondary">
            {s.title} · {s.city} · {s.years} yrs exp
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-mono text-mono-lg tabular-nums text-primary">{s.fit}%</div>
          <div className="text-label-sm text-text-secondary">Role fit score</div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-md border border-outline bg-deep-navy">
        <div className="h-48 w-full sm:h-60">
          <Portrait s={s} />
        </div>
        <div className="flex flex-col gap-sm bg-deep-navy px-lg py-md text-on-deep-navy">
          <div className="flex items-center justify-between gap-md">
            <div className="flex items-center gap-sm">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-gold text-on-brand-gold">
                <Play className="size-4" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="font-mono text-mono-sm tabular-nums">{s.time}</span>
            </div>
            <span className="text-label-sm text-brand-gold">Captions on</span>
          </div>
          <p className="text-body-sm text-on-deep-navy">&#34;{s.quote}&#34;</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-sm">
        <span className="inline-flex items-center gap-xs rounded-sm bg-success-container px-sm py-xs text-label-sm text-on-success-container">
          <Check className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          {s.band}
        </span>
        <span className="inline-flex items-center gap-xs rounded-sm bg-surface-container px-sm py-xs font-mono text-mono-sm text-on-surface">
          <Calendar className="h-3.5 w-3.5 text-text-secondary" strokeWidth={1.75} aria-hidden />
          {s.notice}
        </span>
        <span className="inline-flex items-center gap-xs rounded-sm bg-info-container px-sm py-xs font-mono text-mono-sm text-on-info-container">
          {s.exam}
        </span>
      </div>

      <div className="mt-auto grid grid-cols-3 gap-sm border-t border-outline pt-md">
        <button
          type="button"
          tabIndex={top ? 0 : -1}
          onClick={() => commit(-1)}
          className="inline-flex min-h-[44px] items-center justify-center gap-xs rounded border border-outline bg-surface-card py-sm text-label-lg text-text-secondary hover:bg-surface-container"
        >
          <X className="size-4" strokeWidth={1.75} aria-hidden />
          Pass
        </button>
        <button
          type="button"
          tabIndex={top ? 0 : -1}
          onClick={() => commit(1)}
          className="inline-flex min-h-[44px] items-center justify-center gap-xs rounded border border-outline bg-surface-card py-sm text-label-lg text-primary hover:bg-surface-container"
        >
          <Bookmark className="size-4" strokeWidth={1.75} aria-hidden />
          Shortlist
        </button>
        <button
          type="button"
          tabIndex={top ? 0 : -1}
          onClick={() => onDecide(1, 'Match requested with')}
          className="inline-flex min-h-[44px] items-center justify-center gap-xs rounded bg-primary py-sm text-label-lg text-on-primary hover:bg-secondary-navy"
        >
          <Send className="size-4" strokeWidth={1.75} aria-hidden />
          <span className="max-sm:sr-only">Request match</span>
          <span className="sm:hidden">Request</span>
        </button>
      </div>
    </article>
  )
}

/** Landing-page sample deck: swipe or use the buttons; after the samples, invite sign-in. */
export function LandingDeck() {
  const [index, setIndex] = useState(0)
  const [announce, setAnnounce] = useState('')
  const done = index >= SAMPLES.length

  const decide = useCallback(
    (_dir: -1 | 1, label: string) => {
      const s = SAMPLES[index]
      if (!s) return
      setAnnounce(`${label} ${s.name}.`)
      setIndex((i) => i + 1)
    },
    [index],
  )

  const onKey = (e: React.KeyboardEvent) => {
    if (done) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      decide(e.key === 'ArrowLeft' ? -1 : 1, e.key === 'ArrowLeft' ? 'Passed' : 'Shortlisted')
    }
  }

  return (
    <div className="flex flex-col gap-sm">
      <div
        role="region"
        aria-roledescription="sample candidate deck"
        aria-label="Sample candidates. Swipe, use the buttons, or the left and right arrow keys."
        tabIndex={0}
        onKeyDown={onKey}
        data-testid="landing-deck"
        className="relative h-[620px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-gold sm:h-[600px]"
      >
        {done ? (
          <div
            data-testid="landing-deck-end"
            className="absolute inset-0 flex flex-col items-center justify-center gap-lg rounded-lg border border-outline bg-surface-card p-xl text-center shadow-sm"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-container text-on-gold-container">
              <Lock className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            <h3 className="font-headline text-headline-md text-primary">That&apos;s the sample deck</h3>
            <p className="max-w-sm text-body-md text-text-secondary">
              These were illustrated examples. Sign in to swipe real, verified candidates who match your open
              roles.
            </p>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center gap-xs rounded bg-primary px-xl text-label-lg text-on-primary hover:bg-secondary-navy"
            >
              Sign in to see real candidates
              <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
            </Link>
            <button
              type="button"
              onClick={() => {
                setIndex(0)
                setAnnounce('Sample deck restarted.')
              }}
              className="inline-flex min-h-[44px] items-center gap-xs rounded px-md text-label-lg text-text-secondary hover:bg-surface-container"
            >
              <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden />
              Start the sample again
            </button>
          </div>
        ) : (
          SAMPLES.slice(index, index + 3)
            .map((s, i) => <CandidateCard key={s.name} s={s} top={i === 0} depth={i} onDecide={decide} />)
            .reverse()
        )}
      </div>
      <div className="flex items-center justify-between gap-md text-label-sm text-text-secondary">
        <span>
          {done ? 'Sample finished' : `Sample ${index + 1} of ${SAMPLES.length} · illustrated examples`}
        </span>
        <span className="max-sm:hidden">Swipe or use ← →</span>
      </div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
