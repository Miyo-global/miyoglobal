'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Input } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function SettingsClient({
  autoReveal,
  blocks,
}: {
  autoReveal: boolean
  blocks: { companyId: string; name: string }[]
}) {
  const toast = useToast()
  const [reveal, setReveal] = useState(autoReveal)
  const [list, setList] = useState(blocks)
  const [del, setDel] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState<string | null>(null)
  return (
    <div className="space-y-4">
      <h1 className="font-headline text-headline-lg-mobile text-primary">Settings</h1>
      <Card>
        <h2 className="text-title-md text-on-surface">Matching</h2>
        <Checkbox
          label="Reveal me automatically when a company I marked Interested requests a match"
          checked={reveal}
          onChange={async (e) => {
            const v = e.target.checked
            setReveal(v)
            const r = await api('/api/candidate/settings', { method: 'PATCH', json: { autoReveal: v } })
            if (r.error) toast.show(r.error.message, { tone: 'error' })
            else toast.show('Saved.')
          }}
        />
      </Card>
      <Card>
        <h2 className="text-title-md text-on-surface">Blocked companies</h2>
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
      <Card>
        <h2 className="text-title-md text-on-surface">Notifications</h2>
        <p className="mt-1 text-body-md text-on-surface">
          In the beta, notifications appear inside MIYO only. Email and WhatsApp come later.
        </p>
      </Card>
      <Card>
        <h2 className="text-title-md text-on-surface">Your data</h2>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <a
            href="/api/candidate/export"
            className="inline-flex h-10 items-center justify-center rounded border border-outline bg-surface-card px-4 text-body-sm font-medium text-primary hover:bg-surface-container"
          >
            Download my data
          </a>
          <Button variant="danger" onClick={() => setDel(true)}>
            Delete my account
          </Button>
        </div>
      </Card>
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
