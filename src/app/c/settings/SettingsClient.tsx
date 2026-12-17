'use client'

import { useState } from 'react'
import { LogOut } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { LogoutLink } from '@/components/ui/LogoutLink'
import { Checkbox, Field, Input } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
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
  return (
    <div className="flex flex-col gap-lg">
      <h1 className="sr-only">Settings</h1>
      <Card className="p-lg sm:p-lg">
        <h2 className="font-title text-title-md font-semibold text-primary">Matching</h2>
        <Checkbox
          label="When I mark a role Interested, start with “share my details straight away” ticked"
          checked={reveal}
          onChange={async (e) => {
            const v = e.target.checked
            setReveal(v)
            const r = await api('/api/candidate/settings', { method: 'PATCH', json: { autoReveal: v } })
            if (r.error) toast.show(r.error.message, { tone: 'error' })
            else toast.show('Saved.')
          }}
        />
        <p className="text-body-sm text-text-secondary">
          This only sets the starting position. You still choose for each company and role, and nothing you
          already answered changes.
        </p>
      </Card>
      <Card className="p-lg sm:p-lg">
        <h2 className="font-title text-title-md font-semibold text-primary">Blocked companies</h2>
        {list.length ? (
          <ul className="mt-2 divide-y divide-outline">
            {list.map((b) => (
              <li key={b.companyId} className="flex items-center justify-between py-2">
                <span className="text-body-md text-on-surface">{b.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await api(`/api/candidate/blocks/${b.companyId}`, { method: 'DELETE' })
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
          <p className="mt-2 text-body-md text-on-surface">
            You haven&apos;t blocked any company. You can block one from a match request.
          </p>
        )}
      </Card>
      <Card className="p-lg sm:p-lg">
        <h2 className="font-title text-title-md font-semibold text-primary">Notifications</h2>
        <div className="mt-sm">
          <NotificationPrefs initial={prefs} />
        </div>
      </Card>
      <Card className="p-lg sm:p-lg">
        <h2 className="font-title text-title-md font-semibold text-primary">Your data</h2>
        <div className="mt-md">
          <a
            href="/api/candidate/export"
            className="inline-flex min-h-[40px] w-full items-center justify-center rounded border border-outline bg-surface-container px-lg text-label-lg font-semibold text-primary hover:bg-surface"
          >
            Download my data
          </a>
        </div>
      </Card>
      <Card className="p-lg sm:p-lg">
        <h2 className="font-title text-title-md font-semibold text-primary">Session</h2>
        <p className="mt-xs text-body-sm text-text-secondary">Sign out of MIYO on this device.</p>
        <LogoutLink className="mt-md inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded border border-outline bg-surface-container px-lg text-label-lg font-semibold text-primary hover:bg-surface">
          <LogOut size={16} strokeWidth={1.75} aria-hidden />
          Sign out
        </LogoutLink>
      </Card>
      <section className="rounded-md border border-danger bg-danger-container/50 p-lg">
        <h2 className="font-title text-title-md font-semibold text-danger">Delete account</h2>
        <p className="mt-xs text-body-sm text-on-danger-container">
          Closes your account and takes your profile, pitch and scores out of every deck now. You cannot sign
          in again. This also records an erasure request: the MIYO team then removes your personal details
          and files and confirms when that is done. Until then your records are hidden, not yet deleted. A
          few records we must keep are listed in the privacy notice.
        </p>
        <button
          type="button"
          onClick={() => setDel(true)}
          className="mt-md inline-flex min-h-[40px] w-full items-center justify-center rounded bg-danger px-lg text-label-lg font-semibold text-on-primary hover:opacity-90"
        >
          Delete my account
        </button>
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
          {(p) => (
            <Input
              {...p}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="font-mono"
            />
          )}
        </Field>
      </Sheet>
    </div>
  )
}
