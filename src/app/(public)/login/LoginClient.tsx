'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Monogram } from '@/components/ui/Misc'
import { Wordmark } from '@/components/shell/Wordmark'
import { api } from '@/lib/api'

export type QuickCard = {
  group: string
  userId: string
  seedKey: string
  name: string
  context: string
  tag: string
}

export function LoginClient({ cards, next }: { cards: QuickCard[]; next: string | null }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [unknown, setUnknown] = useState(false)
  const [creating, setCreating] = useState<null | 'CANDIDATE' | 'RECRUITER'>(null)
  const [fullName, setFullName] = useState('')

  const go = (to: string) => {
    window.location.href = to
  }

  const quick = async (c: QuickCard) => {
    setBusy(c.seedKey)
    setError(null)
    const r = await api<{ redirectTo: string }>('/api/auth/quick-login', { json: { userId: c.userId, next } })
    if (r.data) return go(r.data.redirectTo)
    setBusy(null)
    setError(r.error?.message ?? 'Sign-in failed. Try again.')
  }

  const byEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setEmailError(null)
    setUnknown(false)
    setBusy('email')
    const r = await api<{ redirectTo: string }>('/api/auth/email', { json: { email, next } })
    setBusy(null)
    if (r.data) return go(r.data.redirectTo)
    if (r.error?.code === 'NO_DEMO_ACCOUNT') setUnknown(true)
    else setEmailError(r.error?.message ?? 'Sign-in failed. Try again.')
  }

  const signup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!creating) return
    setBusy('signup')
    setEmailError(null)
    const r = await api<{ redirectTo: string }>('/api/auth/signup', {
      json: { email, fullName, role: creating },
    })
    setBusy(null)
    if (r.data) return go(r.data.redirectTo)
    setEmailError(r.error?.message ?? 'Sign-up failed. Try again.')
  }

  const groups = ['Candidates', 'Companies', 'MIYO desk']
  return (
    <main className="mx-auto max-w-content px-4 pb-16 pt-8 sm:px-6">
      <Wordmark />
      <h1 className="mt-10 font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
        Sign in to the MIYO beta
      </h1>
      <p className="mt-2 max-w-prose text-body-md text-on-surface">
        Demo build. Pick an account to sign in as that person. No password needed.
      </p>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-md border border-danger-container bg-danger-container p-3 text-body-sm text-danger"
        >
          {error}
        </p>
      )}
      {groups.map((g) => (
        <section key={g} className="mt-8">
          <h2 className="mb-3 font-headline text-headline-md text-primary">{g}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards
              .filter((c) => c.group === g)
              .map((c) => (
                <li key={c.seedKey}>
                  <button
                    type="button"
                    data-testid={`quick-login-${c.seedKey}`}
                    onClick={() => quick(c)}
                    disabled={!!busy}
                    className="flex min-h-[88px] w-full items-start gap-3 rounded-md border border-outline bg-surface-card p-4 text-left transition-colors duration-state-change hover:border-navy-300 hover:bg-navy-50 disabled:opacity-60"
                  >
                    <Monogram text={c.name[0]} />
                    <span className="min-w-0">
                      <span className="block text-body-md font-semibold text-on-surface">{c.name}</span>
                      <span className="block text-body-sm text-text-secondary">{c.context}</span>
                      <span className="mt-1 block font-mono text-[13px] text-primary">
                        {busy === c.seedKey ? 'Signing in' : c.tag}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}

      <section className="mt-10 max-w-md">
        <h2 className="font-headline text-headline-md text-primary">Or sign in with an email</h2>
        <form onSubmit={byEmail} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="Email" error={!unknown ? emailError : null} className="flex-1">
            {(p) => (
              <Input
                {...p}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setUnknown(false)
                  setCreating(null)
                }}
                placeholder="name@company.com"
                required
              />
            )}
          </Field>
          <Button type="submit" variant="primary" loading={busy === 'email'}>
            Continue
          </Button>
        </form>
        {unknown && (
          <div className="mt-4 rounded-md border border-outline bg-surface-card p-4">
            <p className="text-body-md text-on-surface">No demo account uses that email.</p>
            {!creating ? (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Button variant="secondary" onClick={() => setCreating('CANDIDATE')}>
                  Create a candidate account
                </Button>
                <Button variant="secondary" onClick={() => setCreating('RECRUITER')}>
                  Create a company account
                </Button>
              </div>
            ) : (
              <form onSubmit={signup} className="mt-3 space-y-3">
                <Field label="Full name" error={emailError}>
                  {(p) => (
                    <Input
                      {...p}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      autoComplete="name"
                      required
                    />
                  )}
                </Field>
                <Button type="submit" variant="primary" loading={busy === 'signup'}>
                  {creating === 'CANDIDATE' ? 'Create candidate account' : 'Create company account'}
                </Button>
              </form>
            )}
          </div>
        )}
      </section>
    </main>
  )
}
