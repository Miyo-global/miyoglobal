'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Keyboard, SlidersHorizontal, Users, X } from '@/components/icons'
import { ShareLinkButton } from '@/components/recruiter/ShareLinkButton'
import { SwipeCard } from '@/components/domain/SwipeCard'
import type { PlayerHandle } from '@/components/domain/VideoPlayer'
import { Button, LinkButton } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chips'
import { Checkbox, Field, Select, Textarea } from '@/components/ui/Field'
import { Banner, Card, EmptyState } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { stop } from '@/lib/sample-people'
import { formatDateTime, GST, IST } from '@/lib/dates'
import { PAY_BAND_LABEL, type PayBand } from '@/lib/types'
import type { DeckCard } from '@/lib/views'

type Filters = {
  minFit: number
  bands: PayBand[]
  verifiedOnly: boolean
  maxNotice: number | null
  cities: string[]
  hasInterview: boolean
  showPassed: boolean
  showShortlisted: boolean
}
const DEFAULTS: Filters = {
  minFit: 0,
  bands: ['IN_BAND', 'STRETCH'],
  verifiedOnly: false,
  maxNotice: null,
  cities: [],
  hasInterview: false,
  showPassed: false,
  showShortlisted: false,
}
type Unlocks = { planLeft: number; purchased: number; total: number; planAllowance: number }

export function DeckClient({
  role,
  initial,
  unlocks: initialUnlocks,
  block,
  companyName,
  verified,
  watermark,
  confirmId,
  zone,
  paywall,
  today: initialToday,
  canShare,
}: {
  role: {
    id: string
    title: string
    ref: string
    status: string
    summary: string
    payRange: string
    city: string
  }
  initial: { cards: DeckCard[]; hiddenByFilters: number; cities: string[] }
  unlocks: Unlocks
  block: string | null
  companyName: string
  verified: boolean
  watermark: string
  confirmId: string | null
  zone: 'IN' | 'AE'
  paywall: { text: string; one: string; five: string; canBuy: boolean }
  today: { viewed: number; shortlisted: number; requested: number }
  canShare: boolean
}) {
  const toast = useToast()
  const key = `miyo_deck_filters:${role.id}`
  const [filters, setFilters] = useState<Filters>(DEFAULTS)
  const [cards, setCards] = useState<DeckCard[]>(() => {
    if (!confirmId) return initial.cards
    const hit = initial.cards.find((c) => c.candidateId === confirmId)
    return hit ? [hit, ...initial.cards.filter((c) => c.candidateId !== confirmId)] : initial.cards
  })
  const [hidden, setHidden] = useState(initial.hiddenByFilters)
  const [unlocks, setUnlocks] = useState(initialUnlocks)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [confirm, setConfirm] = useState<DeckCard | null>(null)
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [buying, setBuying] = useState<number | null>(null)
  const [filterOpen, setFilterOpen] = useState(false)
  const [keysOpen, setKeysOpen] = useState(false)
  const [today, setToday] = useState(initialToday)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const [history, setHistory] = useState<{ card: DeckCard; action: 'PASS' | 'SHORTLIST' }[]>([])
  const [announce, setAnnounce] = useState('')
  const [textFirst, setTextFirst] = useState(false)
  const player = useRef<PlayerHandle | null>(null)
  const lastViewed = useRef<string | null>(null)
  const top = cards[0]
  const requestDisabled = block
  const isDefault = JSON.stringify(filters) === JSON.stringify(DEFAULTS)

  const load = useCallback(
    async (f: Filters) => {
      setLoading(true)
      setError(false)
      const r = await api<{ cards: DeckCard[]; hiddenByFilters: number; unlocks: Unlocks }>(
        `/api/deck/${role.id}?limit=100&filters=${encodeURIComponent(JSON.stringify(f))}`,
      )
      setLoading(false)
      if (!r.data) return setError(true)
      setCards(r.data.cards)
      setHidden(r.data.hiddenByFilters)
      setUnlocks(r.data.unlocks)
    },
    [role.id],
  )

  useEffect(() => {
    const saved = localStorage.getItem(key)
    if (saved) {
      try {
        const f = { ...DEFAULTS, ...JSON.parse(saved) } as Filters
        if (JSON.stringify(f) !== JSON.stringify(DEFAULTS)) {
          setFilters(f)
          void load(f)
        }
      } catch {}
    }
  }, [key, load])

  useEffect(() => {
    if (!confirmId || top?.candidateId !== confirmId || block) return
    if (initialUnlocks.total <= 0) setPayOpen(true)
    else setConfirm(top)
  }, [confirmId])

  useEffect(() => {
    if (!top || lastViewed.current === top.candidateId) return
    lastViewed.current = top.candidateId
    setToday((t) => ({ ...t, viewed: t.viewed + 1 }))
    void api(`/api/deck/${role.id}/viewed`, {
      json: {
        candidateId: top.candidateId,
        position: initial.cards.length - cards.length + 1,
        fitScore: top.fit.total,
      },
    })
  }, [top, role.id])

  const applyFilters = (f: Filters) => {
    setFilters(f)
    localStorage.setItem(key, JSON.stringify(f))
    void api(`/api/deck/${role.id}/viewed`, {
      json: {
        candidateId: '',
        position: 0,
        fitScore: 0,
        event: 'deck_filter_changed',
        extra: { filters: f },
      },
    })
    void load(f)
  }

  const next = (list: DeckCard[], said: string) =>
    setAnnounce(
      list[0]
        ? `${said} Next: ${list[0].displayName}, ${list[0].title}. ${list.length} left.`
        : `${said} That was the last one.`,
    )

  const swipe = async (action: 'PASS' | 'SHORTLIST', only?: string) => {
    const card = cards[0]
    // Retry belongs to the person it failed on, not to whoever is on top by now.
    if (only && card?.candidateId !== only) return
    // A ref, because a swipe and a key press can land before React has drawn the first one.
    if (!card || lock.current) return
    lock.current = true
    setBusy(true)
    const rest = cards.slice(1)
    setCards(rest)
    const r = await api(`/api/deck/${role.id}/swipe`, { json: { candidateId: card.candidateId, action } })
    lock.current = false
    setBusy(false)
    if (r.error) {
      // Someone who has gone stays gone; anything else puts the card back with a way to try again.
      const gone = r.error.code === 'CANDIDATE_UNAVAILABLE' || r.error.code === 'ALREADY_REQUESTED'
      if (!gone) setCards([card, ...rest])
      setAnnounce(r.error.message)
      toast.show(r.error.message, {
        tone: 'error',
        ms: 10_000,
        action: gone
          ? undefined
          : { label: 'Retry', onClick: () => void swipeRef.current?.(action, card.candidateId) },
      })
      return
    }
    setHistory((h) => [...h, { card, action }])
    if (action === 'SHORTLIST') setToday((t) => ({ ...t, shortlisted: t.shortlisted + 1 }))
    const said =
      action === 'PASS' ? stop(`Passed on ${card.displayName}`) : `${card.displayName} shortlisted.`
    next(rest, said)
    toast.show(said)
  }
  const swipeRef = useRef<typeof swipe | null>(null)
  useEffect(() => {
    swipeRef.current = swipe
  })

  const undo = async () => {
    const last = history.at(-1)
    if (!last || lock.current) return
    lock.current = true
    setBusy(true)
    const u = await api(`/api/deck/${role.id}/undo`, { json: { candidateId: last.card.candidateId } })
    lock.current = false
    setBusy(false)
    if (u.error?.code !== 'NETWORK') setHistory((h) => h.slice(0, -1))
    if (u.error) return toast.show(u.error.message, { tone: 'error' })
    setCards((cs) => [last.card, ...cs.filter((c) => c.candidateId !== last.card.candidateId)])
    if (last.action === 'SHORTLIST') setToday((t) => ({ ...t, shortlisted: Math.max(0, t.shortlisted - 1) }))
    setAnnounce(`${last.card.displayName} is back.`)
  }

  const openRequest = () => {
    if (!top || requestDisabled) return
    if (unlocks.total <= 0) {
      setPayOpen(true)
      void api(`/api/deck/${role.id}/viewed`, {
        json: {
          candidateId: top.candidateId,
          position: 0,
          fitScore: top.fit.total,
          event: 'paywall_shown',
          extra: { trigger: 'deck' },
        },
      })
      return
    }
    setNote('')
    setConfirm(top)
  }

  const send = async () => {
    if (!confirm || sending) return
    setSending(true)
    const r = await api<{ matchId: string; instant: boolean; respondBy: string; unlocks: Unlocks }>(
      '/api/matches',
      { json: { roleId: role.id, candidateId: confirm.candidateId, note: note || undefined } },
    )
    setSending(false)
    if (r.error) {
      if (r.error.code === 'UNLOCKS_EXHAUSTED') {
        setConfirm(null)
        setUnlocks((u) => ({ ...u, total: 0, planLeft: 0, purchased: 0 }))
        setPayOpen(true)
        return
      }
      const c = confirm
      setConfirm(null)
      if (['CANDIDATE_UNAVAILABLE', 'ALREADY_REQUESTED'].includes(r.error.code))
        setCards((cs) => cs.filter((x) => x.candidateId !== c.candidateId))
      return toast.show(r.error.message, { tone: 'error' })
    }
    const d = r.data!
    setUnlocks(d.unlocks)
    setToday((t) => ({ ...t, requested: t.requested + 1 }))
    const c = confirm
    setConfirm(null)
    setHistory((h) => h.filter((x) => x.card.candidateId !== c.candidateId))
    if (d.instant) {
      flashNext(
        `${c.displayName.replace(/ \w\.$/, '')} had already agreed to share their details for this role. The chat is open.`,
      )
      window.location.href = `/r/matches/${d.matchId}`
      return
    }
    setCards((cs) => cs.filter((x) => x.candidateId !== c.candidateId))
    toast.show(
      `Request sent to ${c.displayName}. ${c.firstName} has until ${formatDateTime(d.respondBy, zone === 'AE' ? GST : IST)}.`,
    )
  }

  const buy = async (quantity: number) => {
    if (!top) return
    setBuying(quantity)
    const r = await api<{ url: string }>('/api/billing/checkout', {
      json: { purpose: 'EXTRA_UNLOCKS', quantity, returnTo: `/r/deck/${role.id}?confirm=${top.candidateId}` },
    })
    setBuying(null)
    if (r.data) window.location.href = r.data.url
    else toast.show(r.error?.message ?? 'Try again.', { tone: 'error' })
  }

  // Only the next poster is fetched early, never its video.
  const nextPoster = cards[1]?.pitch?.posterUrl
  useEffect(() => {
    if (nextPoster) new window.Image().src = nextPoster
  }, [nextPoster])
  useEffect(() => setTextFirst(localStorage.getItem('miyo_text_first') === '1'), [])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO'].includes(tag) || confirm || payOpen || filterOpen) return
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        void swipe('PASS')
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        void swipe('SHORTLIST')
      } else if (e.key === 'Enter' && !['BUTTON', 'A'].includes(tag)) {
        e.preventDefault()
        openRequest()
      } else if (e.key === ' ' && !['BUTTON', 'A'].includes(tag)) {
        e.preventDefault()
        player.current?.toggle()
      } else if (e.key === 'i' && top) {
        window.location.href = `/r/candidates/${top.candidateId}?role=${role.id}`
      } else if (e.key === '?') setKeysOpen((o) => !o)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  const chips = useMemo(() => {
    const out: string[] = []
    if (filters.minFit) out.push(`Fit ${filters.minFit}+`)
    if (JSON.stringify(filters.bands) !== JSON.stringify(DEFAULTS.bands))
      out.push(filters.bands.map((b) => PAY_BAND_LABEL[b]).join(', '))
    if (filters.verifiedOnly) out.push('Verified skills')
    if (filters.maxNotice !== null) out.push(`Notice up to ${filters.maxNotice} days`)
    if (filters.cities.length) out.push(filters.cities.join(', '))
    if (filters.hasInterview) out.push('Has interview score')
    if (filters.showPassed) out.push('Showing passed')
    if (filters.showShortlisted) out.push('Showing shortlisted')
    return out
  }, [filters])

  const firstName = confirm?.firstName ?? ''

  return (
    <div className="grid grid-cols-1 items-start gap-xl lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <header className="mb-xl flex flex-wrap items-end justify-between gap-md">
          <div className="min-w-0">
            <p className="text-label-sm text-text-secondary">
              Your deck · <span className="font-mono">{role.ref}</span>
            </p>
            <h1 className="truncate font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
              {role.title}
            </h1>
            <p className="text-body-sm text-text-secondary">
              <span className="font-mono">{cards.length}</span>{' '}
              {cards.length === 1 ? 'candidate' : 'candidates'} ·{' '}
              <Link href="/r/billing" className="text-primary underline">
                Unlocks:{' '}
                <span data-testid="unlocks-remaining" className="font-mono">
                  {unlocks.total}
                </span>{' '}
                left this month
              </Link>
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setFilterOpen(true)}>
              <SlidersHorizontal size={16} strokeWidth={1.5} /> Filters
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-pressed={textFirst}
              onClick={() => {
                localStorage.setItem('miyo_text_first', textFirst ? '0' : '1')
                setTextFirst(!textFirst)
              }}
            >
              {textFirst ? 'Show video' : 'Read instead'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="hidden lg:inline-flex"
              aria-label="Keyboard shortcuts"
              onClick={() => setKeysOpen((o) => !o)}
            >
              <Keyboard size={16} strokeWidth={1.5} /> ?
            </Button>
          </div>
        </header>

        {role.status !== 'OPEN' ? (
          <Banner tone="info" className="mb-4">
            Preview: publish this role and verify your company to request matches.
          </Banner>
        ) : !verified ? (
          <Banner tone="warning" className="mb-4">
            Verify your company to request matches.
          </Banner>
        ) : block ? (
          <Banner tone="info" className="mb-4">
            {block}
          </Banner>
        ) : null}

        {chips.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <Chip key={c}>{c}</Chip>
            ))}
            <Button variant="ghost" size="sm" onClick={() => applyFilters(DEFAULTS)}>
              Clear
            </Button>
          </div>
        )}

        {keysOpen && (
          <Card className="mb-4 text-body-sm">
            <p className="font-semibold text-on-surface">Keyboard shortcuts</p>
            <ul className="mt-2 grid grid-cols-2 gap-1 font-mono text-on-surface">
              <li>← Pass</li>
              <li>→ Shortlist</li>
              <li>Enter Request introduction</li>
              <li>Space Play or pause</li>
              <li>i Full profile</li>
              <li>? This list</li>
            </ul>
          </Card>
        )}

        <div className="w-full">
          {error ? (
            <Banner
              tone="danger"
              action={
                <Button size="sm" variant="secondary" onClick={() => load(filters)}>
                  Try again
                </Button>
              }
            >
              We couldn&apos;t load candidates. Try again.
            </Banner>
          ) : loading ? (
            <div className="skeleton h-[560px] rounded-lg" aria-label="Loading" role="status" />
          ) : top ? (
            <div className="relative">
              <SwipeCard
                key={top.candidateId}
                card={top}
                watermark={watermark}
                onPass={() => swipe('PASS')}
                onShortlist={() => swipe('SHORTLIST')}
                onOpen={() => (window.location.href = `/r/candidates/${top.candidateId}?role=${role.id}`)}
                onPlayer={(h) => (player.current = h)}
                textFirst={textFirst}
                onMediaRetry={() => void load(filters)}
                footer={
                  <div className="flex flex-col gap-sm">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-xs sm:gap-sm [&>button]:px-md sm:[&>button]:px-xl">
                      <Button
                        variant="secondary"
                        size="lg"
                        disabled={busy}
                        onClick={() => swipe('PASS')}
                        aria-keyshortcuts="ArrowLeft"
                      >
                        <X size={18} strokeWidth={1.75} aria-hidden /> Pass
                      </Button>
                      <Button variant="ghost" size="lg" disabled={busy || !history.length} onClick={undo}>
                        Undo
                      </Button>
                      <Button
                        size="lg"
                        disabled={busy}
                        onClick={() => swipe('SHORTLIST')}
                        aria-keyshortcuts="ArrowRight"
                      >
                        <Bookmark size={18} strokeWidth={1.75} aria-hidden /> Shortlist
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-sm">
                      <p className="text-body-sm text-text-secondary">Pass, shortlist and undo are free.</p>
                      <Button
                        variant="ghost"
                        className="underline underline-offset-4"
                        disabledReason={requestDisabled}
                        onClick={openRequest}
                        aria-keyshortcuts="Enter"
                      >
                        Request introduction · 1 unlock
                      </Button>
                    </div>
                  </div>
                }
              />
            </div>
          ) : cards.length === 0 && hidden === 0 && isDefault && initial.cards.length === 0 ? (
            <Card>
              <EmptyState icon={Users}>
                No published candidates match this role yet. New pitches are reviewed every day.
              </EmptyState>
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon={Users}
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <LinkButton href={`/r/roles/${role.id}/edit`} variant="secondary">
                      Edit role
                    </LinkButton>
                    <Button variant="ghost" onClick={() => applyFilters(DEFAULTS)}>
                      Clear filters
                    </Button>
                    {history.length > 0 && (
                      <Button variant="ghost" disabled={busy} onClick={undo}>
                        Undo
                      </Button>
                    )}
                  </div>
                }
              >
                You&apos;ve seen every published candidate who fits {role.title}. Widen the pay band or add a
                city to see more.
                {hidden > 0 && (
                  <span className="mt-2 block text-body-sm text-text-secondary">
                    <span className="font-mono">{hidden}</span> hidden by your filters.
                  </span>
                )}
              </EmptyState>
            </Card>
          )}
        </div>
      </div>

      <aside className="hidden flex-col gap-lg lg:col-span-4 lg:flex">
        <Card>
          <p className="text-label-sm text-text-secondary">Role summary</p>
          <p className="mt-2 font-mono text-body-md text-on-surface">{role.payRange}</p>
          <p className="text-body-sm text-text-secondary">{role.city}</p>
          <p className="mt-2 text-body-sm text-on-surface">{role.summary}</p>
          <Link
            href={`/r/roles/${role.id}`}
            className="mt-2 inline-block text-body-sm text-primary underline"
          >
            Role details
          </Link>
        </Card>
        <Card>
          <h3 className="mb-xs text-label-md font-semibold text-primary">Today&apos;s deck activity</h3>
          <dl className="flex flex-col gap-xs text-body-sm">
            {[
              ['Reviewed', today.viewed],
              ['Shortlisted (Free)', today.shortlisted],
              ['Match requests', today.requested],
            ].map(([k, n]) => (
              <div key={k as string} className="flex justify-between">
                <dt>{k}</dt>
                <dd className="font-mono tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <p className="text-label-sm text-text-secondary">Shortcuts</p>
          <ul className="mt-2 space-y-1 font-mono text-body-sm text-on-surface">
            <li>← Pass · → Shortlist</li>
            <li>Enter Request introduction</li>
            <li>Space Play · i Profile</li>
          </ul>
        </Card>
        {top && canShare && (
          <Card>
            <p className="text-label-sm text-text-secondary">Share {top.displayName}</p>
            <p className="mt-1 text-body-sm text-on-surface">
              A 7-day link for a hiring manager without a login. Blind details only.
            </p>
            <ShareLinkButton
              key={top.candidateId}
              roleId={role.id}
              candidateId={top.candidateId}
              candidateName={top.displayName}
              label="Create share link"
              className="mt-2"
            />
          </Card>
        )}
      </aside>

      <Sheet
        open={!!confirm}
        onOpenChange={(o) => !o && !sending && setConfirm(null)}
        title="Request an introduction"
        description={
          confirm
            ? confirm.sharesNow
              ? `${confirm.displayName} agreed to share contact details with ${companyName} for this role. The chat opens right away.`
              : `${firstName} has 48 hours to say yes. Until then you see first name and initial only.`
            : ''
        }
        footer={
          <>
            <Button variant="secondary" disabled={sending} onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button loading={sending} onClick={send}>
              Send request
            </Button>
          </>
        }
      >
        <dl className="mb-lg divide-y divide-outline border-y border-outline text-body-sm">
          {(
            [
              ['Candidate', confirm ? `${confirm.displayName}, ${confirm.title}` : ''],
              ['Role', `${role.title} (${role.ref})`],
              ['They will see', `${companyName}, this role, its pay range and your note`],
              ['Cost', `1 unlock. You have ${unlocks.total}, so ${unlocks.total - 1} will be left.`],
              ['If they do not answer', 'The unlock comes back after 48 hours.'],
              ['If they say no', 'The unlock is spent.'],
            ] as const
          ).map(([k, val]) => (
            <div key={k} className="grid grid-cols-[132px_1fr] gap-md py-sm">
              <dt className="text-text-secondary">{k}</dt>
              <dd className="text-on-surface">{val}</dd>
            </div>
          ))}
        </dl>
        <Field
          label={`Why this role might interest ${firstName} (optional)`}
          counter={{ value: note.length, max: 280 }}
        >
          {(p) => (
            <Textarea
              {...p}
              value={note}
              maxLength={280}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
          )}
        </Field>
      </Sheet>

      <Sheet
        open={payOpen}
        onOpenChange={setPayOpen}
        title="Out of unlocks"
        description={paywall.text}
        footer={
          paywall.canBuy ? (
            <div className="flex w-full flex-col gap-2">
              <Button variant="accent" full loading={buying === 1} onClick={() => buy(1)}>
                {paywall.one}
              </Button>
              <Button variant="secondary" full loading={buying === 5} onClick={() => buy(5)}>
                {paywall.five}
              </Button>
              <LinkButton href="/r/billing?change=1" variant="ghost" full>
                See plans
              </LinkButton>
            </div>
          ) : (
            <p className="text-body-sm text-on-surface">
              Ask your company owner to buy unlocks or change the plan.
            </p>
          )
        }
      />

      <Sheet
        open={filterOpen}
        onOpenChange={setFilterOpen}
        title="Filters"
        footer={
          <>
            <Button variant="secondary" onClick={() => applyFilters(DEFAULTS)}>
              Clear
            </Button>
            <Button variant="primary" onClick={() => setFilterOpen(false)}>
              Show candidates
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Minimum fit">
            {(p) => (
              <Select
                {...p}
                value={filters.minFit}
                onChange={(e) => applyFilters({ ...filters, minFit: Number(e.target.value) })}
              >
                {[0, 50, 60, 70, 80].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'Any' : `${n} or more`}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <fieldset>
            <legend className="text-label-md text-on-surface">Pay band</legend>
            {(['IN_BAND', 'STRETCH', 'OUT_OF_BAND'] as PayBand[]).map((b) => (
              <Checkbox
                key={b}
                label={PAY_BAND_LABEL[b]}
                checked={filters.bands.includes(b)}
                onChange={(e) =>
                  applyFilters({
                    ...filters,
                    bands: e.target.checked ? [...filters.bands, b] : filters.bands.filter((x) => x !== b),
                  })
                }
              />
            ))}
          </fieldset>
          <Field label="Maximum notice">
            {(p) => (
              <Select
                {...p}
                value={filters.maxNotice ?? ''}
                onChange={(e) =>
                  applyFilters({
                    ...filters,
                    maxNotice: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              >
                <option value="">Any</option>
                {[0, 15, 30, 45, 60, 90].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'Immediate' : `${n} days`}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {initial.cities.length > 0 && (
            <fieldset>
              <legend className="text-label-md text-on-surface">City</legend>
              <div className={cn('grid grid-cols-2')}>
                {initial.cities.map((c) => (
                  <Checkbox
                    key={c}
                    label={c}
                    checked={filters.cities.includes(c)}
                    onChange={(e) =>
                      applyFilters({
                        ...filters,
                        cities: e.target.checked
                          ? [...filters.cities, c]
                          : filters.cities.filter((x) => x !== c),
                      })
                    }
                  />
                ))}
              </div>
            </fieldset>
          )}
          <Checkbox
            label="Verified skills only"
            checked={filters.verifiedOnly}
            onChange={(e) => applyFilters({ ...filters, verifiedOnly: e.target.checked })}
          />
          <Checkbox
            label="Has an AI interview score"
            checked={filters.hasInterview}
            onChange={(e) => applyFilters({ ...filters, hasInterview: e.target.checked })}
          />
          <Checkbox
            label="Show candidates I passed"
            checked={filters.showPassed}
            onChange={(e) => applyFilters({ ...filters, showPassed: e.target.checked })}
          />
          <Checkbox
            label="Show shortlisted candidates"
            checked={filters.showShortlisted}
            onChange={(e) => applyFilters({ ...filters, showShortlisted: e.target.checked })}
          />
        </div>
      </Sheet>
      <p className="sr-only" aria-live="polite" data-testid="deck-announce">
        {announce}
      </p>
    </div>
  )
}
