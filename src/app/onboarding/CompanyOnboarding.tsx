'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Check } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { LogoutLink } from '@/components/ui/LogoutLink'
import { flashNext } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { SIZE_BANDS } from '@/lib/types'
import { ENTITY_TYPES } from '@/lib/verification-rules'
import { Progress } from './Progress'

type Taken = { companyId: string; companyName: string; ownerName: string } | null
const KEY = 'miyo_company_draft'

export function CompanyOnboarding({
  email,
  domain,
  freeMail,
  taken: initialTaken,
  defaultCountry,
  next,
}: {
  email: string
  domain: string
  freeMail: boolean
  taken: Taken
  defaultCountry: 'IN' | 'AE'
  /** The page they wanted before setup, already checked on the server. */
  next: string | null
}) {
  const [step, setStep] = useState(1)
  const [busy, setBusy] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [taken, setTaken] = useState<Taken>(initialTaken)
  const [f, setF] = useState({
    displayName: '',
    legalName: '',
    country: defaultCountry as string,
    entityType: ENTITY_TYPES[defaultCountry][0].value,
    city: '',
    website: domain ? `https://${domain}` : '',
    sizeBand: '1-10',
    title: '',
  })

  useEffect(() => {
    const saved = localStorage.getItem(KEY)
    if (saved) {
      try {
        setF((x) => ({ ...x, ...JSON.parse(saved) }))
      } catch {}
    }
  }, [])
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(f))
  }, [f])

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const v = e.target.value
    if (k === 'country') setF({ ...f, country: v, entityType: ENTITY_TYPES[v as 'IN'][0].value })
    else setF({ ...f, [k]: v })
  }

  const join = async () => {
    if (!taken) return
    setBusy('join')
    const r = await api<{ redirectTo: string; status: string }>('/api/onboarding/company/join', {
      json: { companyId: taken.companyId },
    })
    setBusy(null)
    if (r.data) {
      if (r.data.status === 'JOINED')
        flashNext(
          `You joined ${taken.companyName}. ${taken.ownerName} can give you a seat to request matches.`,
        )
      window.location.href = r.data.redirectTo
    } else setServerError(r.error?.message ?? 'Try again.')
  }

  const finish = async (then: 'verify' | 'later') => {
    setBusy(then)
    setServerError(null)
    const r = await api<{ redirectTo: string }>('/api/onboarding/company', { json: { ...f, then } })
    setBusy(null)
    if (r.data) {
      localStorage.removeItem(KEY)
      window.location.href = then === 'later' && next ? next : r.data.redirectTo
      return
    }
    if (r.error?.code === 'DOMAIN_TAKEN') {
      setTaken({
        companyId: String(r.error.companyId),
        companyName: String(r.error.companyName),
        ownerName: String(r.error.ownerName ?? 'the owner'),
      })
      setStep(1)
    } else if (r.error?.code === 'VALIDATION') {
      setErrors(r.error.fields ?? {})
      setStep(1)
    } else
      setServerError(r.error?.message ?? "We couldn't save that. Your answers are still here. Try again.")
  }

  if (freeMail) {
    return (
      <div className="space-y-4">
        <Banner tone="warning">Company accounts need a work email.</Banner>
        <LogoutLink className="text-body-sm text-primary underline">Sign out</LogoutLink>
      </div>
    )
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!f.displayName.trim()) e.displayName = 'Enter the name candidates will see.'
    if (!f.legalName.trim()) e.legalName = 'Enter the registered legal name.'
    if (!f.city.trim()) e.city = 'Enter the city.'
    if (!f.title.trim()) e.title = 'Enter your job title.'
    setErrors(e)
    return !Object.keys(e).length
  }

  return (
    <div>
      {step === 2 && (
        <button
          className="mb-4 inline-flex h-11 items-center gap-1 text-body-sm text-primary"
          onClick={() => setStep(1)}
        >
          <ArrowLeft size={16} strokeWidth={1.5} /> Back
        </button>
      )}
      <Progress step={step} total={2} label={step === 1 ? 'Your company' : 'What happens next'} />
      {serverError && (
        <Banner tone="danger" className="mb-4">
          {serverError}
        </Banner>
      )}
      {taken && (
        <Banner
          tone="info"
          className="mb-4"
          action={
            <Button variant="secondary" size="sm" loading={busy === 'join'} onClick={join}>
              Request to join
            </Button>
          }
        >
          {taken.companyName} already uses {domain}. Ask {taken.ownerName} to add you, or request to join.
        </Banner>
      )}
      {step === 1 ? (
        <form
          noValidate
          className="grid gap-md rounded-md border border-outline bg-surface-card p-lg sm:grid-cols-2 sm:p-xl [&>*]:min-w-0"
          onSubmit={(e) => {
            e.preventDefault()
            if (validate()) setStep(2)
          }}
        >
          <h1 className="font-headline text-headline-lg text-primary sm:col-span-2">Your company</h1>
          <p className="text-body-sm text-text-secondary sm:col-span-2">
            Company domain: <span className="font-mono">{domain}</span> (from your email)
          </p>
          <Field label="Company name candidates see" error={errors.displayName}>
            {(p) => (
              <Input
                {...p}
                value={f.displayName}
                onChange={set('displayName')}
                placeholder="e.g. Dunecrest Technologies"
              />
            )}
          </Field>
          <Field label="Legal name" helper="As on your registration documents." error={errors.legalName}>
            {(p) => <Input {...p} value={f.legalName} onChange={set('legalName')} />}
          </Field>
          <Field label="Country">
            {(p) => (
              <Select {...p} value={f.country} onChange={set('country')}>
                <option value="IN">India</option>
                <option value="AE">UAE</option>
                <option value="OTHER">Other</option>
              </Select>
            )}
          </Field>
          {f.country === 'OTHER' && (
            <p className="text-body-sm text-text-secondary sm:col-span-2">
              Billing in INR for now. AED and USD billing for other countries is coming.
            </p>
          )}
          <Field label="Type of company" error={errors.entityType}>
            {(p) => (
              <Select
                {...p}
                value={f.entityType}
                onChange={set('entityType')}
                disabled={f.country === 'OTHER'}
              >
                {ENTITY_TYPES[f.country as 'IN'].map((e) => (
                  <option key={e.value} value={e.value}>
                    {e.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="City" error={errors.city}>
            {(p) => <Input {...p} value={f.city} onChange={set('city')} />}
          </Field>
          <Field label="Website">
            {(p) => <Input {...p} value={f.website} onChange={set('website')} inputMode="url" />}
          </Field>
          <Field label="Company size">
            {(p) => (
              <Select {...p} value={f.sizeBand} onChange={set('sizeBand')}>
                {SIZE_BANDS.map((s) => (
                  <option key={s} value={s}>
                    {s} people
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Your job title" error={errors.title}>
            {(p) => <Input {...p} value={f.title} onChange={set('title')} placeholder="e.g. Founder" />}
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" variant="primary" size="lg" full>
              Continue
            </Button>
          </div>
          <p className="text-body-sm text-text-secondary sm:col-span-2">Signed in as {email}.</p>
        </form>
      ) : (
        <div className="space-y-5">
          <h1 className="font-headline text-headline-lg-mobile text-primary">What happens next</h1>
          <ol className="space-y-3">
            {['Verify your company (about 5 minutes)', 'Post your first role', 'Swipe your deck'].map(
              (t, i) => (
                <li
                  key={t}
                  className="flex items-center gap-3 rounded-md border border-outline bg-surface-card p-4"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-outline font-mono text-body-sm text-on-surface">
                    {i + 1}
                  </span>
                  <span className="text-body-md text-on-surface">{t}</span>
                  {i === 0 && (
                    <Check size={18} strokeWidth={1.5} className="ml-auto text-text-secondary" aria-hidden />
                  )}
                </li>
              ),
            )}
          </ol>
          <p className="text-body-sm text-text-secondary">
            You start on the Free Trial: 5 match requests a month, unlimited swiping.
          </p>
          <Button
            variant="accent"
            size="lg"
            full
            loading={busy === 'verify'}
            onClick={() => finish('verify')}
          >
            Start verification
          </Button>
          <Button variant="ghost" full loading={busy === 'later'} onClick={() => finish('later')}>
            Do this later
          </Button>
        </div>
      )}
    </div>
  )
}
