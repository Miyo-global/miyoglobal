'use client'

import { useEffect, useRef, useState } from 'react'
import { Bookmark, Briefcase } from '@/components/icons'
import { PageTop } from '@/components/candidate/PageTop'
import { cn } from '@/lib/cn'
import { RoleCard } from '@/components/domain/RoleCard'
import { Button, LinkButton } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import type { RoleCardView } from '@/lib/views'

type Action = 'INTERESTED' | 'NOT_FOR_ME'

export function RoleDeckClient({
  initial,
  shareByDefault,
}: {
  initial: RoleCardView[]
  /** Where the per-role sharing choice starts. Off unless the person turned it on in Settings. */
  shareByDefault: boolean
}) {
  const [cards, setCards] = useState(initial)
  const [history, setHistory] = useState<RoleCardView[]>([])
  const [share, setShare] = useState(shareByDefault)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const [announce, setAnnounce] = useState('')
  const toast = useToast()
  const top = cards[0]

  const act = async (action: Action) => {
    if (!top || lock.current) return
    lock.current = true
    setBusy(true)
    const rest = cards.slice(1)
    setCards(rest)
    const r = await api('/api/candidate/role-deck/swipe', {
      json: { roleId: top.roleId, action, shareDetails: action === 'INTERESTED' && share },
    })
    lock.current = false
    setBusy(false)
    if (r.error) {
      const gone = r.error.code === 'ROLE_NOT_OPEN'
      if (!gone) setCards([top, ...rest])
      else setShare(shareByDefault)
      setAnnounce(r.error.message)
      return toast.show(r.error.message, { tone: 'error' })
    }
    setHistory((h) => [...h, top])
    const said =
      action === 'INTERESTED'
        ? share
          ? `${top.company.name} will see you are interested in ${top.title}. If they ask, they get your details at once.`
          : `${top.company.name} will see you are interested in ${top.title}. They still have to ask before they get your details.`
        : `${top.title} removed.`
    setShare(shareByDefault)
    setAnnounce(
      `${said} ${rest[0] ? `Next: ${rest[0].title} at ${rest[0].company.name}.` : 'No more roles.'}`,
    )
    toast.show(said)
  }

  const undo = async () => {
    const last = history.at(-1)
    if (!last || lock.current) return
    lock.current = true
    setBusy(true)
    const r = await api('/api/candidate/role-deck/swipe', {
      method: 'DELETE',
      json: { roleId: last.roleId },
    })
    lock.current = false
    setBusy(false)
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    setHistory((h) => h.slice(0, -1))
    setCards((c) => [last, ...c])
    setShare(shareByDefault)
    setAnnounce(`${last.title} is back.`)
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement | null)?.closest('input,textarea,select')) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        void act(e.key === 'ArrowLeft' ? 'NOT_FOR_ME' : 'INTERESTED')
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  return (
    <div className="flex w-full flex-col gap-lg">
      <PageTop
        title="Roles for you"
        actions={
          <LinkButton
            href="/c/roles/interested"
            variant="secondary"
            size="sm"
            className="hidden lg:inline-flex"
          >
            <Bookmark aria-hidden /> Interested
          </LinkButton>
        }
      >
        <span className="tabular">{cards.length}</span> {cards.length === 1 ? 'role' : 'roles'} left today.
        Always free for you. Use the arrow keys or swipe.
      </PageTop>
      {top ? (
        <div className="mx-auto flex w-full max-w-[520px] flex-col gap-md">
          <RoleCard
            key={top.roleId}
            role={top}
            draggable={!busy}
            className="max-w-none"
            onLeft={() => act('NOT_FOR_ME')}
            onRight={() => act('INTERESTED')}
          />
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-xs sm:gap-sm [&>button]:px-md sm:[&>button]:px-xl">
            <Button
              variant="secondary"
              size="lg"
              disabled={busy}
              onClick={() => act('NOT_FOR_ME')}
              aria-keyshortcuts="ArrowLeft"
            >
              Not for me
            </Button>
            <Button variant="ghost" size="lg" disabled={busy || !history.length} onClick={undo}>
              Undo
            </Button>
            <Button
              size="lg"
              disabled={busy}
              onClick={() => act('INTERESTED')}
              aria-keyshortcuts="ArrowRight"
            >
              Interested
            </Button>
          </div>
          <section
            aria-label="Sharing"
            className={cn(
              'rounded-xl border px-lg py-xs',
              share ? 'border-warning-border/70 bg-warning-container/50' : 'border-outline bg-surface-card',
            )}
          >
            <p className="pt-md text-label-md text-on-surface">
              Interested only tells {top.company.name} you would like to hear more. Sharing is a separate
              choice.
            </p>
            <Checkbox
              label={`If ${top.company.name} asks to meet me about this role, share my full name, email, phone, LinkedIn, employer names, expected pay and résumé straight away.`}
              checked={share}
              onChange={(e) => setShare(e.target.checked)}
            />
            <p className="pb-md text-body-sm text-text-secondary">
              {share
                ? 'Only this company, only this role. Take it back under Interested until they ask.'
                : 'Leave this off and they have to ask first. You then have 48 hours to decide.'}
            </p>
          </section>
          {top.responsibilities.length > 0 && (
            <details className="rounded-xl border border-outline bg-surface-card px-lg py-md">
              <summary className="cursor-pointer text-body-md font-semibold text-on-surface">
                What the job involves
              </summary>
              <ul className="mt-sm list-disc pl-xl text-body-sm text-on-surface">
                {[...top.responsibilities, ...top.mustHaves].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      ) : (
        <EmptyState
          icon={Briefcase}
          action={
            history.length > 0 && (
              <Button variant="ghost" disabled={busy} onClick={undo}>
                Undo
              </Button>
            )
          }
        >
          No new roles fit your profile today. Adding a verified skill or opening up to more cities widens
          this.
        </EmptyState>
      )}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
