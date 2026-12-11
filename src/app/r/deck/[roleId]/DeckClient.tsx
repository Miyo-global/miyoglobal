'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Keyboard, Share2, SlidersHorizontal, Users, X } from '@/components/icons'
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
  const [shareUrl, setShareUrl] = useState<string | null>(null)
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

  const swipe = async (action: 'PASS' | 'SHORTLIST') => {
    const card = cards[0]
    if (!card) return
    setCards((cs) => cs.slice(1))
    if (action === 'SHORTLIST') setToday((t) => ({ ...t, shortlisted: t.shortlisted + 1 }))
    const r = await api(`/api/deck/${role.id}/swipe`, { json: { candidateId: card.candidateId, action } })
    if (r.error) {
      setCards((cs) => [card, ...cs])
      return toast.show(r.error.message, { tone: 'error' })
    }
    toast.show(action === 'PASS' ? `Passed on ${card.displayName}.` : `${card.displayName} shortlisted.`, {
      ms: 10_000,
      action: {
        label: 'Undo',
        onClick: async () => {
          const u = await api(`/api/deck/${role.id}/undo`, { method: 'POST' })
          if (u.error) return toast.show(u.error.message, { tone: 'error' })
          setCards((cs) => [card, ...cs.filter((c) => c.candidateId !== card.candidateId)])
          if (action === 'SHORTLIST') setToday((t) => ({ ...t, shortlisted: Math.max(0, t.shortlisted - 1) }))
        },
      },
    })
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
      setConfirm(null)
      return toast.show(r.error.message, { tone: 'error' })
    }
    const d = r.data!
    setUnlocks(d.unlocks)
    setToday((t) => ({ ...t, requested: t.requested + 1 }))
    const c = confirm
    setConfirm(null)
    if (d.instant) {
      flashNext(`${c.displayName.replace(/ \w\.$/, '')} said yes to this role already. The chat is open.`)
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

  const share = async () => {
    if (!top) return
    const r = await api<{ url: string }>(`/api/roles/${role.id}/share-links`, {
      json: { candidateId: top.candidateId },
    })
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    setShareUrl(r.data!.url)
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || confirm || payOpen || filterOpen) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        void swipe('PASS')
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        void swipe('SHORTLIST')
      } else if (e.key === 'Enter' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
        e.preventDefault()
        openRequest()
      } else if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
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
  const left = `${unlocks.total} left this month`

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-label-sm tracking-wider uppercase text-text-secondary">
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
              <li>Enter Request match</li>
              <li>Space Play or pause</li>
              <li>i Full profile</li>
              <li>? This list</li>
            </ul>
          </Card>
        )}

        <div className="mx-auto w-full max-w-[420px] pb-28 lg:pb-0">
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
            <div className="skeleton h-[560px] rounded-xl" aria-label="Loading" role="status" />
          ) : top ? (
            <div className="relative">
              {cards.slice(1, 3).map((c, i) => (
                <div
                  key={c.candidateId}
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-full rounded-xl border border-outline bg-surface-card shadow-1"
                  style={{
                    transform: `translateY(${(i + 1) * 8}px) scale(${i === 0 ? 0.96 : 0.92})`,
                    zIndex: -1 - i,
                  }}
                />
              ))}
              <SwipeCard
                key={top.candidateId}
                card={top}
                watermark={watermark}
                onPass={() => swipe('PASS')}
                onShortlist={() => swipe('SHORTLIST')}
                onOpen={() => (window.location.href = `/r/candidates/${top.candidateId}?role=${role.id}`)}
                onPlayer={(h) => (player.current = h)}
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

        {top && (
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-outline bg-surface px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 lg:static lg:mx-auto lg:mt-4 lg:max-w-[420px] lg:border-0 lg:bg-transparent lg:p-0">
            <div className="mx-auto grid max-w-[420px] grid-cols-[1fr_1fr_1.4fr] gap-2">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => swipe('PASS')}
                aria-keyshortcuts="ArrowLeft"
              >
                <X size={18} strokeWidth={1.5} /> Pass
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => swipe('SHORTLIST')}
                aria-keyshortcuts="ArrowRight"
              >
                <Bookmark size={18} strokeWidth={1.5} /> Shortlist
              </Button>
              <Button
                variant="accent"
                size="lg"
                className="h-auto min-h-12 flex-col gap-0 py-1 leading-tight"
                disabledReason={requestDisabled}
                onClick={openRequest}
                aria-keyshortcuts="Enter"
              >
                Request match
                <span className="text-[12px] font-normal">1 unlock · {left}</span>
              </Button>
            </div>
          </div>
        )}
      </div>

      <aside className="hidden space-y-4 lg:block">
        <Card>
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">Role summary</p>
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
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">Today</p>
          <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
            {[
              ['Viewed', today.viewed],
              ['Shortlisted', today.shortlisted],
              ['Requested', today.requested],
            ].map(([k, n]) => (
              <div key={k as string}>
                <dd className="font-mono text-headline-md text-on-surface">{n}</dd>
                <dt className="text-body-sm text-text-secondary">{k}</dt>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">Shortcuts</p>
          <ul className="mt-2 space-y-1 font-mono text-body-sm text-on-surface">
            <li>← Pass · → Shortlist</li>
            <li>Enter Request match</li>
            <li>Space Play · i Profile</li>
          </ul>
        </Card>
        {top && canShare && (
          <Card>
            <p className="text-label-sm tracking-wider uppercase text-text-secondary">
              Share {top.displayName}
            </p>
            <p className="mt-1 text-body-sm text-on-surface">
              A 7-day link for a hiring manager without a login. Blind details only.
            </p>
            {shareUrl ? (
              <p className="mt-2 break-all font-mono text-[12px] text-primary" data-testid="share-url">
                {shareUrl}
              </p>
            ) : (
              <Button variant="secondary" size="sm" className="mt-2" onClick={share}>
                <Share2 size={16} strokeWidth={1.5} /> Create share link
              </Button>
            )}
          </Card>
        )}
      </aside>

      <Sheet
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Request a match"
        description={
          confirm?.interested
            ? `${confirm.displayName} already marked this role Interested. Requesting opens the chat right away. This uses 1 of your ${unlocks.total} remaining unlocks.`
            : confirm
              ? `Request a match with ${confirm.displayName}? This uses 1 of your ${unlocks.total} remaining unlocks. ${firstName} has 48 hours to accept.`
              : ''
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant="accent" loading={sending} onClick={send} autoFocus>
              Send request
            </Button>
          </>
        }
      >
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
      <span className="sr-only">{companyName}</span>
    </div>
  )
}
