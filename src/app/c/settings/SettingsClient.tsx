'use client'

import { useState } from 'react'
import { Download, LogOut } from '@/components/icons'
import { PageTop } from '@/components/candidate/PageTop'
import { Button, LinkButton, buttonClass } from '@/components/ui/Button'
import { LogoutLink } from '@/components/ui/LogoutLink'
import { Checkbox, Field, Input } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { NotificationPrefs } from '@/components/shared/NotificationPrefs'
import type { NotifyPrefs } from '@/lib/notify-prefs'

export function SettingsClient({
  autoReveal,
  blocks,
  prefs,
}: {
  autoReveal: boolean
  prefs: NotifyPrefs
  blocks: { companyId: string; name: string }[]
}) {
  const toast = useToast()
  const [reveal, setReveal] = useState(autoReveal)
  const [list, setList] = useState(blocks)
  const [del, setDel] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const panel = 'rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]'
  const h2 = 'font-heading text-title-lg text-primary'
  return (
    <div className="flex flex-col gap-xl">
      <PageTop title="Settings and privacy">
        How companies reach you, who is blocked, and your data. Closing your account is at the bottom.
      </PageTop>
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <section className={panel}>
          <h2 className={h2}>Matching</h2>
          <Checkbox
            className="mt-sm"
            label="When I mark a role Interested, start with “share my details straight away” ticked"
            checked={reveal}
            onChange={async (e) => {
              const v = e.target.checked
              setReveal(v)
              const r = await api('/api/candidate/settings', { method: 'PATCH', json: { autoReveal: v } })
              if (r.error) {
                setReveal(!v)
                toast.show(r.error.message, { tone: 'error' })
              } else toast.show('Saved.')
            }}
          />
          <p className="text-body-sm text-text-secondary">
            This only sets the starting position. You still choose for each company and role, and nothing you
            already answered changes.
          </p>
        </section>
        <section className={panel}>
          <h2 className={h2}>Blocked companies</h2>
          {list.length ? (
            <ul className="mt-sm divide-y divide-outline">
              {list.map((b) => (
                <li key={b.companyId} className="flex items-center justify-between gap-md py-sm">
                  <span className="text-body-md text-on-surface">{b.name}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      const r = await api(`/api/candidate/blocks/${b.companyId}`, { method: 'DELETE' })
                      if (r.error) return toast.show(r.error.message, { tone: 'error' })
                      setList(list.filter((x) => x.companyId !== b.companyId))
                      toast.show(`${b.name} can see your profile again.`)
                    }}
                  >
                    Unblock
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-sm text-body-md text-on-surface">
              You haven&apos;t blocked any company. You can block one from a match request.
            </p>
          )}
        </section>
      </div>
      <section className={panel}>
        <h2 className={h2}>Notifications</h2>
        <p className="mt-xs text-body-sm text-text-secondary">
          Choose what reaches you in the app and by email. Account and security notices always do.
        </p>
        <div className="mt-md">
          <NotificationPrefs initial={prefs} />
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <section className={panel}>
          <h2 className={h2}>Your data and privacy</h2>
          <p className="mt-xs text-body-sm text-text-secondary">
            Download a copy of your data as a file. The privacy notice explains what we keep and why.
          </p>
          <div className="mt-md flex flex-wrap gap-sm">
            <a href="/api/candidate/export" className={buttonClass('secondary')}>
              <Download aria-hidden /> Download my data
            </a>
            <LinkButton href="/legal/privacy" variant="ghost">
              Privacy notice
            </LinkButton>
          </div>
        </section>
        <section className={panel}>
          <h2 className={h2}>Session</h2>
          <p className="mt-xs text-body-sm text-text-secondary">Sign out of MIYO on this device.</p>
          <LogoutLink className={buttonClass('secondary', 'md', 'mt-md')}>
            <LogOut aria-hidden />
            Sign out
          </LogoutLink>
        </section>
      </div>
      <section
        className="rounded-xl border border-danger-border/70 bg-surface-card p-5 sm:p-[26px]"
        aria-labelledby="danger-h"
      >
        <p className="text-label-sm font-semibold text-danger">Danger zone</p>
        <h2 id="danger-h" className="mt-xs font-heading text-title-lg text-primary">
          Delete account
        </h2>
        <p className="mt-xs max-w-prose text-body-sm text-on-surface">
          Closes your account and takes your profile, pitch and scores out of every deck now. You cannot sign
          in again. This also records an erasure request: the MIYO team then removes your personal details and
          files and confirms when that is done. Until then your records are hidden, not yet deleted. A few
          records we must keep are listed in the privacy notice.
        </p>
        <Button variant="danger" className="mt-md" onClick={() => setDel(true)}>
          Delete my account
        </Button>
      </section>
      <Sheet
        open={del}
        onOpenChange={setDel}
        title="Delete your account?"
        description="Your profile and pitch leave every deck now. Companies in active matches see that you left MIYO. Type DELETE to confirm."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDel(false)}>
              Keep my account
            </Button>
            <Button
              variant="danger-solid"
              disabled={confirm !== 'DELETE'}
              onClick={async () => {
                const r = await api<{ redirectTo: string }>('/api/candidate/settings', {
                  method: 'DELETE',
                  json: { confirm },
                })
                if (r.data) window.location.href = r.data.redirectTo
                else setErr(r.error?.message ?? 'Try again.')
              }}
            >
              Delete my account
            </Button>
          </>
        }
      >
        <Field label="Type DELETE" error={err}>
          {(p) => <Input {...p} value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
        </Field>
      </Sheet>
    </div>
  )
}
