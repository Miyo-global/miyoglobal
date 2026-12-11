'use client'

import { useState } from 'react'
import { Copy, Share2 } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

type Link = { id: string; url: string; expiresAt: string }

/** Creates a 7-day blind share link and lets the recruiter copy it or turn it off again. */
export function ShareLinkButton({
  roleId,
  candidateId,
  candidateName,
  label = 'Share link',
  size = 'sm',
  variant = 'secondary',
  className,
}: {
  roleId: string
  candidateId: string
  candidateName: string
  label?: React.ReactNode
  size?: 'sm' | 'md'
  variant?: 'secondary' | 'ghost'
  className?: string
}) {
  const toast = useToast()
  const [link, setLink] = useState<Link | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<null | 'create' | 'revoke'>(null)
  const [revoked, setRevoked] = useState(false)

  const create = async () => {
    setBusy('create')
    const r = await api<Link>(`/api/roles/${roleId}/share-links`, { json: { candidateId } })
    setBusy(null)
    if (r.error) return toast.show(r.error.message, { tone: 'error' })
    setLink(r.data!)
    setRevoked(false)
    setOpen(true)
  }

  const expires = link
    ? new Date(link.expiresAt).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : ''

  return (
    <>
      <Button
        size={size}
        variant={variant}
        className={className}
        loading={busy === 'create'}
        onClick={create}
      >
        {typeof label === 'string' ? (
          <>
            <Share2 size={16} strokeWidth={1.5} aria-hidden /> {label}
          </>
        ) : (
          label
        )}
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={revoked ? 'Share link turned off' : `Share ${candidateName}`}
        description={
          revoked
            ? 'Anyone who opens the link now sees that it was turned off.'
            : 'A blind profile for a hiring manager without a login. Name, contact details and employers stay hidden.'
        }
        footer={
          revoked ? (
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Done
            </Button>
          ) : (
            <>
              <Button
                variant="danger-solid"
                loading={busy === 'revoke'}
                onClick={async () => {
                  if (!link) return
                  setBusy('revoke')
                  const r = await api(`/api/share-links/${link.id}`, { method: 'DELETE' })
                  setBusy(null)
                  if (r.error) return toast.show(r.error.message, { tone: 'error' })
                  setRevoked(true)
                }}
              >
                Turn off link
              </Button>
              <Button
                onClick={async () => {
                  await navigator.clipboard?.writeText(link?.url ?? '').catch(() => {})
                  toast.show('Share link copied. It expires in 7 days.')
                }}
              >
                <Copy size={16} strokeWidth={1.5} aria-hidden /> Copy link
              </Button>
            </>
          )
        }
      >
        {link && !revoked && (
          <div className="flex flex-col gap-sm">
            <p
              className="break-all rounded border border-outline bg-surface px-md py-sm font-mono text-mono-sm text-primary"
              data-testid="share-url"
            >
              {link.url}
            </p>
            <p className="text-body-sm text-text-secondary">
              Expires <span className="font-mono">{expires}</span>. You can turn it off any time from the role
              page.
            </p>
          </div>
        )}
      </Sheet>
    </>
  )
}
