'use client'

import { useState } from 'react'
import { authCall } from '@/components/account/auth-call'
import { clearOnboardingAnswers } from '@/components/ui/LogoutLink'
import { Button, buttonClass } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { api } from '@/lib/api'
import { enterHref } from '@/lib/account-errors'
import { cn } from '@/lib/cn'
import { Check } from '@/components/icons'
import { StatusChip } from '@/components/ui/Chips'
import { Banner } from '@/components/ui/Misc'

type Connection = {
  provider: 'credential' | 'google' | 'twitter'
  label: string
  id: string | null
  since: string | null
  available: boolean
}

/** One stage of account setup: a numbered panel with its state, so the next thing to do stands out. */
export function Step({
  n,
  id,
  title,
  state,
  children,
}: {
  n: number
  id: string
  title: string
  state: 'done' | 'next' | 'later' | 'optional'
  children: React.ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'rounded-xl border bg-surface-card p-5 sm:p-[26px]',
        state === 'next' ? 'border-primary' : 'border-outline',
      )}
    >
      <div className="flex items-start gap-md">
        <span
          aria-hidden
          className={cn(
            'tabular grid size-8 shrink-0 place-items-center rounded-full text-label-md',
            state === 'done' && 'bg-success-container text-on-success-container',
            state === 'next' && 'bg-primary text-on-primary',
            (state === 'later' || state === 'optional') && 'border border-outline text-text-secondary',
          )}
        >
          {state === 'done' ? <Check size={16} strokeWidth={2.4} /> : n}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-sm">
            <h2 id={id} className="font-heading text-h3 text-primary">
              {title}
            </h2>
            <StatusChip tone={state === 'done' ? 'success' : state === 'next' ? 'gold' : 'neutral'}>
              {STATE_LABEL[state]}
            </StatusChip>
          </div>
          {children}
        </div>
      </div>
    </section>
  )
}
const STATE_LABEL = { done: 'Done', next: 'Next step', later: 'After step 1', optional: 'Optional' }

export function AccountClient({
  email,
  verified,
  intent: initialIntent,
  suggestCompany,
  initialError,
  connections,
  children,
}: {
  email: string | null
  verified: boolean
  intent: 'CANDIDATE' | 'COMPANY' | null
  suggestCompany: boolean
  initialError: string | null
  connections: Connection[]
  /** Extra steps, such as authenticator setup, placed before the session controls. */
  children?: React.ReactNode
}) {
  const [error, setError] = useState(initialError)
  const [busy, setBusy] = useState<string | null>(null)
  const [intent, setIntent] = useState(initialIntent)
  const [address, setAddress] = useState(email ?? '')
  const [code, setCode] = useState<string | null>(null)
  const connected = connections.filter((c) => c.id).length

  const run = async (key: string, fn: () => Promise<{ error?: string } | void>) => {
    setBusy(key)
    setError(null)
    const r = await fn()
    if (r?.error) setError(r.error)
    setBusy(null)
  }

  const connect = (provider: 'google' | 'twitter') =>
    run(provider, async () => {
      const r = await authCall<{ url: string }>('/link-social', {
        provider,
        callbackURL: '/account',
        errorCallbackURL: '/account',
        disableRedirect: true,
      })
      if (r.data) window.location.href = r.data.url
      return r
    })

  const choose = (v: 'CANDIDATE' | 'COMPANY') =>
    run(v, async () => {
      const r = await api('/api/account/intent', { json: { intent: v } })
      if (r.error) return { error: r.error.message }
      setIntent(v)
      window.location.href = enterHref()
    })

  return (
    <div className="flex flex-col gap-lg">
      <div aria-live="polite">{error && <Banner tone="danger">{error}</Banner>}</div>

      <Step n={1} id="mail" title="Confirm your email" state={verified && email ? 'done' : 'next'}>
        {verified && email ? (
          <p className="mt-sm text-body-md text-on-surface">
            <span className="break-all font-semibold">{email}</span>{' '}
            <span className="text-success">Confirmed</span>
            <span className="mt-xs block text-body-sm text-text-secondary">
              This shows you can read mail at this address. It says nothing about your work history or your
              company.
            </span>
          </p>
        ) : (
          <form
            className="mt-sm flex flex-col gap-lg"
            onSubmit={(e) => {
              e.preventDefault()
              void run('mail', async () => {
                if (code === null) {
                  const r = await authCall('/email-otp/request-email-change', { newEmail: address })
                  if (!r.error) setCode('')
                  return r
                }
                const r = await authCall('/email-otp/change-email', { newEmail: address, otp: code })
                if (!r.error) window.location.href = '/account'
                return r
              })
            }}
          >
            <p className="text-body-md text-on-surface">
              The provider you signed in with did not give us a confirmed address. Add one to continue.
            </p>
            <Field label="Email address">
              {(p) => (
                <Input
                  {...p}
                  type="email"
                  autoComplete="email"
                  required
                  disabled={code !== null}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              )}
            </Field>
            {code !== null && (
              <Field
                label="8-digit code"
                helper="If that address can receive mail from us, the code is there."
              >
                {(p) => (
                  <Input
                    {...p}
                    inputMode="numeric"
                    autoComplete="one-time-code"

                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  />
                )}
              </Field>
            )}
            <div className="flex flex-wrap gap-md">
              <Button type="submit" loading={busy === 'mail'}>
                {code === null ? 'Send me a code' : 'Confirm email'}
              </Button>
              {code !== null && (
                <Button type="button" variant="ghost" onClick={() => setCode(null)}>
                  Use another address
                </Button>
              )}
            </div>
          </form>
        )}
      </Step>

      <Step
        n={2}
        id="intent"
        title="How you will use MIYO"
        state={!verified ? 'later' : intent ? 'done' : 'next'}
      >
        {!verified ? (
          <p className="mt-sm text-body-md text-text-secondary">
            Once your email is confirmed, choose whether you are here to find work or to hire.
          </p>
        ) : intent ? (
          <>
            <p className="mt-sm text-body-md text-on-surface">
              {intent === 'CANDIDATE'
                ? 'You are here to find work.'
                : 'You are here to hire. The MIYO desk checks your company and your role in it before you can see anyone’s contact details.'}
            </p>
            <a href={enterHref()} className={buttonClass('primary', 'md', 'mt-lg')}>
              {intent === 'CANDIDATE' ? 'Go to my profile' : 'Go to my company'}
            </a>
          </>
        ) : (
          <>
            <p className="mt-sm text-body-md text-on-surface">
              You choose this once.
              {suggestCompany &&
                ' Your address looks like a work address. That is only a hint; it does not join you to a company.'}
            </p>
            <div className="mt-lg flex flex-wrap gap-md">
              <Button loading={busy === 'CANDIDATE'} onClick={() => choose('CANDIDATE')}>
                I am looking for a job
              </Button>
              <Button variant="secondary" loading={busy === 'COMPANY'} onClick={() => choose('COMPANY')}>
                I am hiring
              </Button>
            </div>
          </>
        )}
      </Step>

      <Step n={3} id="connections" title="Account connections" state="optional">
        <p className="mt-xs text-body-sm text-text-secondary">
          Ways to sign in. We keep the provider&apos;s account number and nothing else. Changes need a sign-in
          from the last ten minutes.
        </p>
        <ul className="mt-sm divide-y divide-outline">
          {connections.map((c) => (
            <li key={c.provider} className="flex flex-wrap items-center justify-between gap-md py-md">
              <div className="min-w-0">
                <p className="text-label-lg text-on-surface">{c.label}</p>
                <p className="text-body-sm text-text-secondary">
                  {c.since
                    ? `Connected ${c.since}`
                    : c.provider === 'credential'
                      ? 'Not set'
                      : c.available
                        ? 'Not connected'
                        : 'Not available on this beta yet'}
                </p>
              </div>
              {c.provider !== 'credential' &&
                (c.id ? (
                  <Button
                    variant="secondary"
                    loading={busy === c.provider}
                    disabled={connected < 2}
                    onClick={() =>
                      run(c.provider, async () => {
                        const r = await authCall('/unlink-account', { accountId: c.id })
                        if (!r.error) window.location.href = '/account'
                        return r
                      })
                    }
                  >
                    Disconnect {c.label}
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    loading={busy === c.provider}
                    disabled={!c.available || !verified}
                    onClick={() => connect(c.provider as 'google' | 'twitter')}
                  >
                    Connect {c.label}
                  </Button>
                ))}
            </li>
          ))}
        </ul>
      </Step>

      {children}

      <section
        aria-labelledby="session"
        className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]"
      >
        <h2 id="session" className="font-heading text-h3 text-primary">
          This session
        </h2>
        <p className="mt-xs text-body-sm text-text-secondary">
          Sign out here, or end every session on every device, for example after using a shared computer.
        </p>
        <div className="mt-lg flex flex-wrap gap-md">
          <Button
            variant="secondary"
            loading={busy === 'out'}
            onClick={() =>
              run('out', async () => {
                const r = await authCall('/sign-out')
                await fetch('/api/auth/logout', { method: 'POST' })
                clearOnboardingAnswers()
                if (!r.error) window.location.href = '/login'
                return r
              })
            }
          >
            Sign out
          </Button>
          <Button
            variant="ghost"
            loading={busy === 'all'}
            onClick={() =>
              run('all', async () => {
                const r = await authCall('/revoke-sessions')
                await fetch('/api/auth/logout', { method: 'POST' })
                clearOnboardingAnswers()
                if (!r.error) window.location.href = '/login'
                return r
              })
            }
          >
            Sign out everywhere
          </Button>
        </div>
      </section>
    </div>
  )
}
