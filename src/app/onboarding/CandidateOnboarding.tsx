'use client'

import { useMemo, useState } from 'react'
import { ArrowLeft, Search, X } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Checkbox, CurrencyInput, Field, Input, Select } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { flashNext } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { NOTICE_OPTIONS, ROLE_FAMILIES, ROLE_FAMILY_LABEL, SKILL_LEVEL_LABEL } from '@/lib/types'
import { Progress } from './Progress'

type Pick = { skillId: string; name: string; hasExam: boolean; level: number; years: number }
type Draft = {
  firstName: string
  lastName: string
  currentTitle: string
  roleFamily: string
  yearsExperience: number
  city: string
  country: string
  openTo: string
  skills: Pick[]
  payCurrency: string
}

const LABELS = ['About you', 'Your skills', 'Pay and availability']
const SERVER_ERROR = "We couldn't save that. Your answers are still here. Try again."

export function CandidateOnboarding({
  initialStep,
  fullName,
  draft,
  catalog,
}: {
  initialStep: number
  fullName: string
  draft: Draft | null
  catalog: { id: string; name: string; hasExam: boolean }[]
}) {
  const [first, ...rest] = fullName.split(' ')
  const [step, setStep] = useState(initialStep)
  const [busy, setBusy] = useState(false)
  const [serverError, setServerError] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [s1, setS1] = useState({
    firstName: draft?.firstName ?? first ?? '',
    lastName: draft?.lastName ?? rest.join(' '),
    currentTitle: draft?.currentTitle ?? '',
    roleFamily: draft?.roleFamily ?? '',
    yearsExperience: draft ? String(draft.yearsExperience) : '',
    city: draft?.city ?? '',
    country: draft?.country ?? '',
    openTo: draft?.openTo ?? '',
  })
  const [skills, setSkills] = useState<Pick[]>(draft?.skills ?? [])
  const [q, setQ] = useState('')
  const [s3, setS3] = useState({
    payAmount: '',
    payCurrency: draft?.payCurrency ?? (s1.country === 'AE' ? 'AED' : 'INR'),
    noticePeriodDays: '30',
    workModes: [] as string[],
  })

  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    return catalog
      .filter((s) => !skills.some((k) => k.skillId === s.id) && (!t || s.name.toLowerCase().includes(t)))
      .slice(0, 8)
  }, [q, catalog, skills])

  const submit = async (n: number, payload: unknown) => {
    setBusy(true)
    setServerError(false)
    setErrors({})
    const r = await api<{ nextStep?: number; redirectTo?: string }>(`/api/onboarding/candidate/${n}`, {
      json: payload,
    })
    setBusy(false)
    if (r.error) {
      if (r.error.code === 'VALIDATION') setErrors(r.error.fields ?? { _: r.error.message })
      else setServerError(true)
      return null
    }
    return r.data ?? null
  }

  const later = async () => {
    const r = await submit(step, { later: true })
    if (r?.redirectTo) window.location.href = r.redirectTo
  }

  const set1 = (k: keyof typeof s1) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setS1({ ...s1, [k]: e.target.value })

  return (
    <div>
      {step > 1 && (
        <Button variant="ghost" size="sm" className="-ml-[14px] mb-md" onClick={() => setStep(step - 1)}>
          <ArrowLeft aria-hidden /> Back
        </Button>
      )}
      <Progress step={step} labels={LABELS} />
      {serverError && (
        <Banner tone="danger" className="mb-lg">
          {SERVER_ERROR}
        </Banner>
      )}

      {step === 1 && (
        <form
          noValidate
          className="flex flex-col gap-lg"
          onSubmit={async (e) => {
            e.preventDefault()
            const r = await submit(1, { ...s1 })
            if (r?.nextStep) setStep(2)
          }}
        >
          <div>
            <h1 className="font-heading text-h1 text-primary">About you</h1>
            <p className="mt-xs text-body-md text-text-secondary">
              The basics companies filter on. You can change any of this later.
            </p>
          </div>
          <div className="grid gap-md sm:grid-cols-2">
            <Field label="First name" error={errors.firstName}>
              {(p) => (
                <Input
                  {...p}
                  name="firstName"
                  value={s1.firstName}
                  onChange={set1('firstName')}
                  autoComplete="given-name"
                />
              )}
            </Field>
            <Field label="Last name" error={errors.lastName}>
              {(p) => (
                <Input
                  {...p}
                  name="lastName"
                  value={s1.lastName}
                  onChange={set1('lastName')}
                  autoComplete="family-name"
                />
              )}
            </Field>
          </div>
          <p className="-mt-sm rounded-md bg-surface p-md text-body-sm text-text-secondary">
            Companies see &quot;{s1.firstName || 'Sameer'} {(s1.lastName || 'P')[0]}.&quot; until you accept a
            match.
          </p>
          <Field label="Current title" error={errors.currentTitle}>
            {(p) => (
              <Input
                {...p}
                name="currentTitle"
                value={s1.currentTitle}
                onChange={set1('currentTitle')}
                placeholder="e.g. Backend Engineer"
              />
            )}
          </Field>
          <Field label="Role family" error={errors.roleFamily}>
            {(p) => (
              <Select {...p} name="roleFamily" value={s1.roleFamily} onChange={set1('roleFamily')}>
                <option value="">Pick one</option>
                {ROLE_FAMILIES.map((f) => (
                  <option key={f} value={f}>
                    {ROLE_FAMILY_LABEL[f]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="grid gap-md sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <Field label="Years of experience" error={errors.yearsExperience}>
              {(p) => (
                <Input
                  {...p}
                  name="yearsExperience"
                  inputMode="numeric"
                  value={s1.yearsExperience}
                  onChange={set1('yearsExperience')}
                />
              )}
            </Field>
            <Field label="City" error={errors.city}>
              {(p) => (
                <Input
                  {...p}
                  name="city"
                  value={s1.city}
                  onChange={set1('city')}
                  autoComplete="address-level2"
                />
              )}
            </Field>
          </div>
          <div className="grid gap-md sm:grid-cols-2">
            <Field label="Country" error={errors.country}>
              {(p) => (
                <Select {...p} name="country" value={s1.country} onChange={set1('country')}>
                  <option value="">Pick one</option>
                  <option value="IN">India</option>
                  <option value="AE">UAE</option>
                </Select>
              )}
            </Field>
            <Field label="Open to work in" error={errors.openTo}>
              {(p) => (
                <Select {...p} name="openTo" value={s1.openTo} onChange={set1('openTo')}>
                  <option value="">Pick one</option>
                  <option value="IN">India</option>
                  <option value="AE">UAE</option>
                  <option value="BOTH">India and the UAE</option>
                </Select>
              )}
            </Field>
          </div>
          <Button type="submit" variant="primary" size="lg" full loading={busy}>
            Continue
          </Button>
        </form>
      )}

      {step === 2 && (
        <form
          noValidate
          className="flex flex-col gap-lg"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!skills.length) {
              setErrors({ skills: 'Pick at least one skill so companies can find you.' })
              return
            }
            const r = await submit(2, {
              skills: skills.map(({ skillId, level, years }) => ({ skillId, level, years })),
            })
            if (r?.nextStep) setStep(3)
          }}
        >
          <h1 className="font-heading text-h1 text-primary">Your skills</h1>
          <p className="text-body-md text-on-surface">Pick 1 to 8 skills and how strong you are in each.</p>
          <Field label="Find a skill" error={errors.skills}>
            {(p) => (
              <div className="relative">
                <Search
                  size={18}
                  strokeWidth={1.5}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
                  aria-hidden
                />
                <Input
                  {...p}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="React, SQL, Warehouse Operations"
                  className="pl-9"
                />
              </div>
            )}
          </Field>
          {skills.length < 8 && (
            <ul
              className="divide-y divide-outline overflow-hidden rounded-lg border border-outline bg-surface-card"
              aria-label="Skill results"
            >
              {results.length === 0 ? (
                <li className="p-3 text-body-sm text-on-surface">
                  No skill called &quot;{q}&quot; yet. Pick the closest one; you can add detail in your pitch.
                </li>
              ) : (
                results.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className="flex min-h-[44px] w-full items-center justify-between px-3 text-left text-body-md hover:bg-surface-container"
                      onClick={() => {
                        setSkills([
                          ...skills,
                          { skillId: s.id, name: s.name, hasExam: s.hasExam, level: 3, years: 1 },
                        ])
                        setQ('')
                        setErrors({})
                      }}
                    >
                      {s.name}
                      {s.hasExam && <span className="text-body-sm text-on-surface">Exam available</span>}
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
          <ul className="flex flex-col gap-sm">
            {skills.map((s, i) => (
              <li key={s.skillId} className="rounded-lg border border-outline bg-surface-card p-md">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-on-surface">
                    {s.name}{' '}
                    {s.hasExam && (
                      <span className="ml-1 text-body-sm font-normal text-on-surface">Exam available</span>
                    )}
                  </p>
                  <button
                    type="button"
                    aria-label={`Remove ${s.name}`}
                    className="flex h-11 w-11 items-center justify-center text-text-secondary"
                    onClick={() => setSkills(skills.filter((_, j) => j !== i))}
                  >
                    <X size={18} strokeWidth={1.5} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-md">
                  <Field label="Level">
                    {(p) => (
                      <Select
                        {...p}
                        value={s.level}
                        onChange={(e) =>
                          setSkills(
                            skills.map((k, j) => (j === i ? { ...k, level: Number(e.target.value) } : k)),
                          )
                        }
                      >
                        {[1, 2, 3, 4, 5].map((l) => (
                          <option key={l} value={l}>
                            {l} {SKILL_LEVEL_LABEL[l]}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label="Years">
                    {(p) => (
                      <Input
                        {...p}
                        inputMode="numeric"

                        value={s.years}
                        onChange={(e) =>
                          setSkills(
                            skills.map((k, j) =>
                              j === i ? { ...k, years: Number(e.target.value.replace(/\D/g, '')) || 0 } : k,
                            ),
                          )
                        }
                      />
                    )}
                  </Field>
                </div>
              </li>
            ))}
          </ul>
          <Button type="submit" variant="primary" size="lg" full loading={busy}>
            Continue
          </Button>
          <Button type="button" variant="ghost" full onClick={later}>
            Save and finish later
          </Button>
        </form>
      )}

      {step === 3 && (
        <form
          noValidate
          className="flex flex-col gap-lg"
          onSubmit={async (e) => {
            e.preventDefault()
            const r = await submit(3, {
              ...s3,
              payAmount: s3.payAmount === '' ? NaN : Number(s3.payAmount),
              noticePeriodDays: Number(s3.noticePeriodDays),
            })
            if (r?.redirectTo) {
              flashNext('Profile saved. Next: your 60-second pitch.')
              window.location.href = r.redirectTo
            }
          }}
        >
          <h1 className="font-heading text-h1 text-primary">Pay and availability</h1>
          <Field label="Currency">
            {(p) => (
              <Select
                {...p}
                value={s3.payCurrency}
                onChange={(e) => setS3({ ...s3, payCurrency: e.target.value })}
              >
                <option value="INR">INR, per year</option>
                <option value="AED">AED, per month</option>
              </Select>
            )}
          </Field>
          <Field
            label="Expected pay"
            error={errors.payAmount}
            helper={
              s1.country === 'AE' && s3.payCurrency === 'INR'
                ? 'Most UAE roles pay in AED per month.'
                : 'Companies see a band (In-Band, Stretch or Out-of-Band), never this number, until you accept a match.'
            }
          >
            {(p) => (
              <CurrencyInput
                {...p}
                name="payAmount"
                prefix={s3.payCurrency === 'INR' ? '₹' : 'AED'}
                suffix={s3.payCurrency === 'INR' ? 'lakh a year' : 'a month'}
                value={s3.payAmount}
                onChange={(e) => setS3({ ...s3, payAmount: e.target.value.replace(/[^\d.]/g, '') })}
              />
            )}
          </Field>
          {s1.country === 'AE' && s3.payCurrency === 'INR' && (
            <p className="text-body-sm text-text-secondary">
              Companies see a band (In-Band, Stretch or Out-of-Band), never this number, until you accept a
              match.
            </p>
          )}
          <Field label="Notice period" error={errors.noticePeriodDays}>
            {(p) => (
              <Select
                {...p}
                value={s3.noticePeriodDays}
                onChange={(e) => setS3({ ...s3, noticePeriodDays: e.target.value })}
              >
                {NOTICE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'Immediate' : `${n} days`}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <fieldset>
            <legend className="mb-sm text-label-md text-on-surface">Work modes</legend>
            {[
              ['ONSITE', 'Onsite'],
              ['HYBRID', 'Hybrid'],
              ['REMOTE', 'Remote'],
            ].map(([v, l]) => (
              <Checkbox
                key={v}
                label={l}
                checked={s3.workModes.includes(v)}
                onChange={(e) =>
                  setS3({
                    ...s3,
                    workModes: e.target.checked ? [...s3.workModes, v] : s3.workModes.filter((x) => x !== v),
                  })
                }
              />
            ))}
            {errors.workModes && <p className="text-body-sm text-danger">{errors.workModes}</p>}
          </fieldset>
          <Button type="submit" variant="primary" size="lg" full loading={busy}>
            Finish and record my pitch
          </Button>
          <Button type="button" variant="ghost" full onClick={later}>
            Save and finish later
          </Button>
        </form>
      )}
    </div>
  )
}
