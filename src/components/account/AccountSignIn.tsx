'use client'

import { enterHref } from '@/lib/account-errors'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { authCall } from './auth-call'

type Mode = 'signin' | 'signup' | 'verify' | 'forgot' | 'reset' | 'second'
const TITLE: Record<Mode, string> = {
  signin: 'Sign in with your account',
  signup: 'Create your account',
  verify: 'Confirm your email',
  forgot: 'Set a new password',
  reset: 'Choose a new password',
  second: 'Enter your authenticator code',
}
const ACTION: Record<Mode, string> = {
  signin: 'Sign in',
  signup: 'Create account',
  verify: 'Confirm email',
  forgot: 'Send me a code',
  reset: 'Save new password',
  second: 'Continue',
}
const RESEND_SECONDS = 45
const linkClass =
  '-mx-sm inline-flex min-h-[44px] items-center rounded-[10px] px-sm text-label-md text-primary transition-colors duration-fast hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-60'

export function AccountSignIn({
  open,
  providers,
  initialError,
  next = null,
}: {
  open: boolean
  providers: { google: boolean; twitter: boolean }
  initialError: string | null
  next?: string | null
}) {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState(initialError)
  const [info, setInfo] = useState<string | null>(null)
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setWait((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const to = (m: Mode, message: string | null = null) => {
    setMode(m)
    setError(null)
    setInfo(message)
    setCode('')
  }
  const sent = `If ${email} can receive mail from us, an 8-digit code is on its way. It works for 10 minutes.`

  const signIn = async () => {
    const r = await authCall<{ twoFactorRedirect?: boolean }>('/sign-in/email', { email, password })
    if (r.data?.twoFactorRedirect) {
      setPassword('')
      to('second')
      return
    }
    if (!r.error) {
      window.location.href = enterHref(next)
      return
    }
    if (r.code === 'EMAIL_NOT_VERIFIED') {
      await authCall('/email-otp/send-verification-otp', { email, type: 'email-verification' })
      setWait(RESEND_SECONDS)
      to('verify', sent)
      return
    }
    setError(r.error)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('form')
    setError(null)
    if (mode === 'signin') await signIn()
    else if (mode === 'signup') {
      const r = await authCall('/sign-up/email', { email, password, name })
      if (r.error) setError(r.error)
      else {
        setWait(RESEND_SECONDS)
        to('verify', sent)
      }
    } else if (mode === 'verify') {
      const r = await authCall('/email-otp/verify-email', { email, otp: code, password })
      if (r.code === 'PASSWORD_NEEDED') {
        to('forgot')
        setError(r.error!)
      } else if (r.error) setError(r.error)
      else await signIn()
    } else if (mode === 'forgot') {
      const r = await authCall('/email-otp/request-password-reset', { email })
      if (r.error) setError(r.error)
      else {
        setWait(RESEND_SECONDS)
        setPassword('')
        to('reset', sent)
      }
    } else if (mode === 'second') {
      // Six digits from the authenticator app, or one of the backup codes.
      const r = /^\d{6}$/.test(code)
        ? await authCall('/two-factor/verify-totp', { code })
        : await authCall('/two-factor/verify-backup-code', { code })
      if (r.error) setError(r.error)
      else window.location.href = enterHref(next)
    } else {
      const r = await authCall('/email-otp/reset-password', { email, otp: code, password })
      if (r.error) setError(r.error)
      else {
        setPassword('')
        to(
          'signin',
          'Your password is changed and every other session is signed out. Sign in with the new one.',
        )
      }
    }
    setBusy(null)
  }

  const resend = async () => {
    setWait(RESEND_SECONDS)
    const r =
      mode === 'reset'
        ? await authCall('/email-otp/request-password-reset', { email })
        : await authCall('/email-otp/send-verification-otp', { email, type: 'email-verification' })
    if (r.error) setError(r.error)
    else setInfo(sent)
  }

  const social = async (provider: 'google' | 'twitter') => {
    setBusy(provider)
    setError(null)
    const r = await authCall<{ url: string }>('/sign-in/social', {
      provider,
      callbackURL: enterHref(next),
      errorCallbackURL: '/login',
      disableRedirect: true,
    })
    if (r.data) {
      window.location.href = r.data.url
      return
    }
    setBusy(null)
    setError(r.error!)
  }

  const hasCode = mode === 'verify' || mode === 'reset' || mode === 'second'
  const hasPassword = mode === 'signin' || mode === 'signup' || mode === 'reset'
  const newPassword = mode !== 'signin'

  if (!open)
    return (
      <section
        aria-labelledby="account-title"
        className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]"
      >
        <h2 id="account-title" className="font-heading text-h2 text-primary">
          Personal accounts
        </h2>
        <p className="mt-sm text-body-md text-text-secondary">
          Personal accounts are not open on this beta yet, because it cannot send confirmation emails. Use the
          sample accounts to look around.
        </p>
        {initialError && (
          <Banner tone="danger" className="mt-md">
            {initialError}
          </Banner>
        )}
      </section>
    )

  return (
    <section
      aria-labelledby="account-title"
      className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]"
    >
      <h2 id="account-title" className="font-heading text-h2 text-primary">
        {TITLE[mode]}
      </h2>
      <div aria-live="polite">
        {error && (
          <Banner tone="danger" className="mt-md">
            {error}
          </Banner>
        )}
        {info && (
          <Banner tone="info" className="mt-md">
            {info}
          </Banner>
        )}
      </div>
      <div className="mt-lg min-w-0">
        <form onSubmit={submit} className="flex flex-col gap-lg">
          {mode === 'signup' && (
            <Field label="Full name">
              {(p) => (
                <Input
                  {...p}
                  name="name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              )}
            </Field>
          )}
          {hasCode ? (
            <Field
              label={mode === 'second' ? 'Code from your authenticator app' : '8-digit code'}
              helper={mode === 'second' ? 'Six digits, or one of your backup codes.' : undefined}
            >
              {(p) => (
                <Input
                  {...p}
                  name="code"
                  inputMode={mode === 'second' ? 'text' : 'numeric'}
                  autoComplete="one-time-code"
                  required

                  value={code}
                  onChange={(e) =>
                    setCode(
                      mode === 'second'
                        ? e.target.value.replace(/[^\w-]/g, '').slice(0, 20)
                        : e.target.value.replace(/\D/g, '').slice(0, 8),
                    )
                  }
                />
              )}
            </Field>
          ) : (
            <Field label="Email address">
              {(p) => (
                <Input
                  {...p}
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              )}
            </Field>
          )}
          {hasPassword && (
            <Field
              label={mode === 'reset' ? 'New password' : 'Password'}
              helper={newPassword ? 'At least 12 characters. A few unrelated words work well.' : undefined}
            >
              {(p) => (
                <div className="flex gap-sm">
                  <Input
                    {...p}
                    type={show ? 'text' : 'password'}
                    name="password"
                    autoComplete={newPassword ? 'new-password' : 'current-password'}
                    minLength={newPassword ? 12 : undefined}
                    maxLength={128}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    aria-pressed={show}
                    aria-label={show ? 'Hide password' : 'Show password'}
                    onClick={() => setShow((s) => !s)}
                  >
                    {show ? 'Hide' : 'Show'}
                  </Button>
                </div>
              )}
            </Field>
          )}
          <Button type="submit" size="lg" full loading={busy === 'form'}>
            {ACTION[mode]}
          </Button>
        </form>
        <div className="mt-md flex flex-wrap justify-between gap-x-lg">
          {mode === 'signin' && (
            <>
              <button type="button" className={linkClass} onClick={() => to('signup')}>
                Create an account
              </button>
              <button type="button" className={linkClass} onClick={() => to('forgot')}>
                Forgot password?
              </button>
            </>
          )}
          {hasCode && mode !== 'second' && (
            <button type="button" className={linkClass} disabled={wait > 0} onClick={resend}>
              {wait > 0 ? `Send a new code in ${wait} s` : 'Send a new code'}
            </button>
          )}
          {mode !== 'signin' && (
            <button type="button" className={linkClass} onClick={() => to('signin')}>
              Back to sign in
            </button>
          )}
        </div>
        {(mode === 'signin' || mode === 'signup') && (
          <div className="mt-md border-t border-outline pt-lg">
            <p className="text-label-sm text-text-secondary">Or continue with</p>
            <div className="mt-sm grid gap-sm sm:grid-cols-2">
              {(['google', 'twitter'] as const).map((p) => {
                const label = p === 'google' ? 'Google' : 'X'
                return (
                  <div key={p} className="min-w-0">
                    <Button
                      type="button"
                      variant="secondary"
                      full
                      loading={busy === p}
                      disabled={!providers[p]}
                      onClick={() => social(p)}
                    >
                      Continue with {label}
                    </Button>
                    {!providers[p] && (
                      <p className="mt-xs text-label-sm text-text-secondary">
                        {label} sign-in is not connected on this beta yet.
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
