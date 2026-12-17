'use client'

import { useState } from 'react'
import { Button, LinkButton } from '@/components/ui/Button'
import { Field, Select } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { CLOSE_REASONS } from '@/lib/close-reasons'
import { Pencil } from '@/components/icons'

export function RoleActions({
  id,
  status,
  compact,
  title,
  pending,
}: {
  id: string
  status: string
  compact?: boolean
  title: string
  pending?: number
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [closeOpen, setCloseOpen] = useState(false)
  const [pauseOpen, setPauseOpen] = useState<null | 'pause' | 'resume'>(null)
  const [reason, setReason] = useState<string>(CLOSE_REASONS[0])
  const toast = useToast()
  const act = async (path: string, done: string, json?: unknown, go?: (d: unknown) => string) => {
    setBusy(path)
    const r = await api(`/api/roles/${id}/${path}`, { method: 'POST', json: json ?? {} })
    setBusy(null)
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    flashNext(done)
    if (go) window.location.href = go(r.data)
    else window.location.reload()
  }
  const size = compact ? 'sm' : 'md'
  return (
    <div className="flex flex-wrap items-center gap-sm">
      {['OPEN', 'DRAFT', 'PAUSED'].includes(status) && (
        <LinkButton href={`/r/deck/${id}`} variant={compact ? 'ghost' : 'primary'} size={size}>
          Open deck
        </LinkButton>
      )}
      {!['CLOSED', 'FILLED'].includes(status) && (
        <LinkButton href={`/r/roles/${id}/edit`} variant={compact ? 'ghost' : 'secondary'} size={size}>
          <Pencil aria-hidden /> Edit
        </LinkButton>
      )}
      {status === 'OPEN' && (
        <Button variant="ghost" size={size} onClick={() => setPauseOpen('pause')}>
          Pause
        </Button>
      )}
      {status === 'PAUSED' && (
        <Button variant="ghost" size={size} onClick={() => setPauseOpen('resume')}>
          Resume
        </Button>
      )}
      {['OPEN', 'PAUSED', 'DRAFT'].includes(status) && (
        <Button variant="ghost" size={size} onClick={() => setCloseOpen(true)}>
          Close
        </Button>
      )}
      <Button
        variant="ghost"
        size={size}
        loading={busy === 'duplicate'}
        onClick={() =>
          act('duplicate', 'Copy saved as a draft.', {}, (d) => `/r/roles/${(d as { id: string }).id}/edit`)
        }
      >
        Duplicate
      </Button>
      <Sheet
        open={pauseOpen !== null}
        onOpenChange={(o) => !o && setPauseOpen(null)}
        title={pauseOpen === 'resume' ? `Resume ${title}?` : `Pause ${title}?`}
        description={
          pauseOpen === 'resume'
            ? 'The role goes back into candidate decks today. It counts towards your open-role limit again.'
            : 'The role leaves candidate decks and stops counting towards your open-role limit. Pending requests and active chats stay as they are. You can resume it at any time.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setPauseOpen(null)}>
              Cancel
            </Button>
            {pauseOpen === 'resume' ? (
              <Button loading={busy === 'resume'} onClick={() => act('resume', `${title} is open again.`)}>
                Resume role
              </Button>
            ) : (
              <Button
                loading={busy === 'pause'}
                onClick={() => act('pause', `${title} paused. It left all decks.`)}
              >
                Pause role
              </Button>
            )}
          </>
        }
      >
        {pending ? (
          <p className="text-body-sm text-on-surface">
            <span>{pending}</span> pending {pending === 1 ? 'request stays' : 'requests stay'} open until the
            candidate answers or the request expires.
          </p>
        ) : null}
      </Sheet>
      <Sheet
        open={closeOpen}
        onOpenChange={setCloseOpen}
        title={`Close ${title}?`}
        description={`The role leaves all decks.${pending ? ` ${pending} pending ${pending === 1 ? 'request is' : 'requests are'} withdrawn and the unlocks come back.` : ''} Active chats stay open.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCloseOpen(false)}>
              Keep it
            </Button>
            <Button
              variant="danger-solid"
              loading={busy === 'close'}
              onClick={() => act('close', `${title} closed.`, { reason })}
            >
              Close role
            </Button>
          </>
        }
      >
        <Field label="Reason">
          {(p) => (
            <Select {...p} value={reason} onChange={(e) => setReason(e.target.value)}>
              {CLOSE_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          )}
        </Field>
      </Sheet>
    </div>
  )
}
