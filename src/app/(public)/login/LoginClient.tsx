'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Monogram } from '@/components/ui/Misc'
import { TriangleAlert } from '@/components/icons'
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

export function LoginClient({
  cards,
  next,
  notice,
}: {
  cards: QuickCard[]
  next: string | null
  notice?: React.ReactNode
}) {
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
  const initials = (n: string) =>
    n
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
  const sub: Record<string, string> = {
    Candidates: 'Free candidate accounts',
    Companies: 'Recruiter and hiring manager workspaces',
    'MIYO desk': 'Internal operations and moderation',
  }
  return (
    <>
      <header className="border-b border-outline bg-surface">
        <div className="mx-auto flex h-[72px] max-w-[1080px] items-center justify-between px-lg sm:px-xl">
          <Wordmark />
          <span className="rounded-sm bg-gold-container px-sm py-[2px] font-mono text-mono-sm text-on-gold-container">
            Beta environment · One-click access
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-[1080px] px-lg pb-4xl pt-2xl sm:px-xl">
        {notice && <div className="mb-xl max-w-prose">{notice}</div>}
        <h1 className="font-headline text-headline-lg text-primary">Sign in to the MIYO beta</h1>
        <p className="mt-sm max-w-prose text-body-md text-text-secondary">
          Choose a demo persona for instant access, or sign in with an email address. No password needed on
          this build.
        </p>
        {error && (
          <p
            role="alert"
            className="mt-lg rounded-md border border-danger-container bg-danger-container p-md text-body-sm text-danger"
          >
            {error}
          </p>
        )}
        <div className="mt-xl grid items-start gap-xl lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-xl">
            {groups.map((g) => (
              <section key={g} className="rounded-md border border-outline bg-surface-card p-lg sm:p-xl">
                <div className="mb-md flex items-center justify-between gap-md border-b border-outline pb-md">
                  <h2 className="font-title text-title-lg font-semibold text-primary">{g}</h2>
                  <span className="text-label-sm text-text-secondary">{sub[g]}</span>
                </div>
                <ul className="grid gap-md sm:grid-cols-2">
                  {cards
                    .filter((c) => c.group === g)
                    .map((c) => (
                      <li key={c.seedKey}>
                        <button
                          type="button"
                          data-testid={`quick-login-${c.seedKey}`}
                          onClick={() => quick(c)}
                          disabled={!!busy}
                          className="flex min-h-[72px] w-full items-start gap-md rounded border border-outline bg-surface-card p-md text-left transition-colors duration-state-change hover:border-outline-strong hover:bg-surface disabled:opacity-60"
                        >
                          <Monogram
                            text={initials(c.name)}
                            size={36}
                            className={
                              g === 'MIYO desk'
                                ? 'bg-brand-gold text-on-brand-gold'
                                : 'font-body text-label-md text-on-primary'
                            }
                          />
                          <span className="min-w-0">
                            <span className="block text-label-lg font-semibold text-on-surface">
                              {c.name}
                            </span>
                            <span className="block text-body-sm text-text-secondary">{c.context}</span>
                            <span className="mt-xs block text-label-sm text-success">
                              {busy === c.seedKey ? 'Signing in' : c.tag}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>

          <section className="rounded-md border border-outline bg-surface-card p-lg sm:p-xl">
            <h2 className="font-title text-title-lg font-semibold text-primary">Sign in by email</h2>
            <p className="mt-xs text-body-sm text-text-secondary">
              Enter an existing beta email, or a new address to start onboarding.
            </p>
            <form onSubmit={byEmail} className="mt-lg flex flex-col gap-md">
              <Field label="Email address" error={!unknown ? emailError : null}>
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
              <p className="flex gap-sm rounded border border-warning bg-warning-container p-md text-body-sm text-on-warning-container">
                <TriangleAlert size={16} strokeWidth={1.75} className="mt-[2px] shrink-0" aria-hidden />
                Company accounts need a work email. Free domains such as gmail.com can only create candidate
                accounts.
              </p>
              <Button type="submit" variant="primary" full loading={busy === 'email'}>
                Continue to MIYO beta
              </Button>
            </form>
            {unknown && (
              <div className="mt-4 rounded-md border border-outline bg-surface-card p-4">
                <p className="text-body-md text-on-surface">No demo account uses that email.</p>
                {!creating ? (
                  <div className="mt-md flex flex-col gap-sm">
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
        </div>
      </main>
    </>
  )
}
