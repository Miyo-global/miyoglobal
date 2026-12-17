'use client'

import { useState } from 'react'
import { Button, buttonClass } from '@/components/ui/Button'
import { Banner } from '@/components/ui/Misc'
import { Field, Input } from '@/components/ui/Field'
import { authCall } from './auth-call'

/** Turns on authenticator-app codes. Desk accounts cannot open the desk without them. */
export function TwoFactorSetup({ enabled }: { enabled: boolean }) {
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [setup, setSetup] = useState<{ key: string; uri: string; backup: string[] } | null>(null)
  const [done, setDone] = useState(enabled)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (done)
    return (
      <p className="mt-sm text-body-md text-on-surface">
        Authenticator codes are on. Every sign-in with your password asks for one.
      </p>
    )

  const start = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const r = await authCall<{ totpURI: string; backupCodes: string[] }>('/two-factor/enable', { password })
    setBusy(false)
    if (!r.data) return setError(r.error!)
    setPassword('')
    setSetup({
      uri: r.data.totpURI,
      key: new URL(r.data.totpURI).searchParams.get('secret') ?? '',
      backup: r.data.backupCodes,
    })
  }

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const r = await authCall('/two-factor/verify-totp', { code })
    setBusy(false)
    if (r.error) return setError(r.error)
    setDone(true)
  }

  return (
    <div className="mt-md">
      {error && (
        <Banner tone="danger" className="mb-md">
          {error}
        </Banner>
      )}
      {!setup ? (
        <form onSubmit={start} className="flex flex-col gap-lg">
          <Field label="Your password" helper="We ask again before changing how you sign in.">
            {(p) => (
              <Input
                {...p}
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>
          <Button type="submit" loading={busy} className="self-start">
            Set up authenticator codes
          </Button>
        </form>
      ) : (
        <form onSubmit={confirm} className="flex flex-col gap-lg">
          <p className="text-body-md text-on-surface">
            In your authenticator app, add an account with this setup key, then type the six-digit code it
            shows.
          </p>
          <p className="tabular break-all rounded-md border border-outline bg-surface p-md text-body-md">
            {setup.key}
          </p>
          <a href={setup.uri} className={buttonClass('secondary', 'md', 'self-start')}>
            Open in an authenticator app on this device
          </a>
          <div>
            <p className="text-label-lg text-on-surface">Backup codes</p>
            <p className="text-body-sm text-text-secondary">
              Each works once if you lose your phone. Keep them somewhere safe; we will not show them again.
            </p>
            <ul className="tabular mt-sm grid grid-cols-2 gap-xs rounded-md border border-outline bg-surface p-md text-body-sm">
              {setup.backup.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
          <Field label="Six-digit code">
            {(p) => (
              <Input
                {...p}
                inputMode="numeric"
                autoComplete="one-time-code"

                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            )}
          </Field>
          <Button type="submit" loading={busy} className="self-start">
            Turn on
          </Button>
        </form>
      )}
    </div>
  )
}
