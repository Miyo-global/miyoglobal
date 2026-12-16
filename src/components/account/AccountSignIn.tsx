'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { authCall } from './auth-call'

type Mode = 'signin' | 'signup' | 'verify' | 'forgot' | 'reset'
const TITLE: Record<Mode, string> = {
  signin: 'Sign in with your account',
  signup: 'Create your account',
  verify: 'Confirm your email',
  forgot: 'Set a new password',
  reset: 'Choose a new password',
}
const ACTION: Record<Mode, string> = {
  signin: 'Sign in',
  signup: 'Create account',
  verify: 'Confirm email',
  forgot: 'Send me a code',
  reset: 'Save new password',
}
const RESEND_SECONDS = 45
const linkClass =
  'min-h-[44px] text-left text-label-lg text-primary underline underline-offset-4 disabled:opacity-60'

export function AccountSignIn({
  open,
  providers,
  initialError,
}: {
  open: boolean
  providers: { google: boolean; twitter: boolean }
  initialError: string | null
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
    const r = await authCall('/sign-in/email', { email, password })
    if (!r.error) {
      window.location.href = '/account'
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
      callbackURL: '/account',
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

  const hasCode = mode === 'verify' || mode === 'reset'
  const hasPassword = mode === 'signin' || mode === 'signup' || mode === 'reset'
  const newPassword = mode !== 'signin'

  return (
    <section
      aria-labelledby="account-title"
      className="rounded-md border border-outline bg-surface-card p-lg sm:p-xl"
    >
      <h2 id="account-title" className="font-title text-title-lg text-primary">
        {TITLE[mode]}
      </h2>
      {!open && (
        <p className="mt-sm rounded border border-outline bg-surface p-md text-body-sm text-on-surface">
          Personal accounts are not open on this beta yet, because it cannot send confirmation emails. Use the
          sample accounts to look around.
        </p>
      )}
      <div aria-live="polite">
        {error && (
          <p role="alert" className="mt-md rounded bg-danger-container p-md text-body-sm text-danger">
            {error}
          </p>
        )}
        {info && (
          <p className="mt-md rounded bg-info-container p-md text-body-sm text-on-info-container">{info}</p>
        )}
      </div>
      <fieldset disabled={!open} className="mt-lg min-w-0">
        <legend className="sr-only">{TITLE[mode]}</legend>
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
            <Field label="8-digit code">
              {(p) => (
                <Input
                  {...p}
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  className="font-mono"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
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
          {hasCode && (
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
          <div className="mt-md flex flex-col gap-sm border-t border-outline pt-lg">
            {(['google', 'twitter'] as const).map((p) => {
              const label = p === 'google' ? 'Google' : 'X'
              return (
                <div key={p}>
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    full
                    loading={busy === p}
                    disabled={!providers[p]}
                    onClick={() => social(p)}
                  >
                    Continue with {label}
                  </Button>
                  {open && !providers[p] && (
                    <p className="mt-xs text-body-sm text-text-secondary">
                      {label} sign-in is not connected on this beta yet.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </fieldset>
    </section>
  )
}
