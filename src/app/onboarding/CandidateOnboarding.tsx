'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { ChoiceGroup, CurrencyInput, Field, Input, Select } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { NOTICE_OPTIONS, ROLE_FAMILIES, ROLE_FAMILY_LABEL } from '@/lib/types'
import {
  COUNTRY,
  FIELD_NAME,
  GROUP_NAME,
  SCREENS,
  WORK_MODE_OPTIONS,
  firstScreen,
  issues,
  noticeLabel,
  payload,
  rolesSeen,
  screenOf,
  type Answers,
  type CatalogSkill,
} from './answers'
import { Brief } from './Brief'
import { Progress } from './Progress'
import { SkillPicker } from './SkillPicker'

const SERVER_ERROR = "We couldn't save that. Your answers are still here. Try again."
const GROUPS = [0, 1, 2]

export function CandidateOnboarding({
  userId,
  initialStep,
  initial,
  catalog,
}: {
  userId: string
  initialStep: number
  initial: Answers
  catalog: CatalogSkill[]
}) {
  const storeKey = `miyo_onboarding_${userId}`
  const start = firstScreen(initialStep - 1)
  const [a, setA] = useState(initial)
  const [screen, setScreen] = useState(start)
  const [reached, setReached] = useState(start)
  const [returnTo, setReturnTo] = useState<number | null>(null)
  const [restored, setRestored] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [busy, setBusy] = useState<'next' | 'exit' | null>(null)
  const [unsaved, setUnsaved] = useState<{ lines: string[]; someSaved: boolean } | null>(null)
  const saved = useRef(GROUPS.map((g) => (g < initialStep - 1 ? JSON.stringify(payload(initial, g)) : null)))
  const heading = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const moved = useRef(false)
  const leaving = useRef(false)

  useEffect(() => {
    try {
      const kept = JSON.parse(sessionStorage.getItem(storeKey) ?? 'null')
      if (kept) {
        const limit = SCREENS.findLastIndex((s) => s.group === initialStep - 1)
        setA((x) => ({ ...x, ...kept.a }))
        setReached(Math.max(start, Math.min(limit, kept.reached)))
        setScreen(Math.min(limit, kept.screen))
      }
    } catch {}
    setRestored(true)
  }, [storeKey, start, initialStep])

  useEffect(() => {
    if (!restored || leaving.current) return
    try {
      sessionStorage.setItem(storeKey, JSON.stringify({ a, screen, reached }))
    } catch {}
  }, [restored, storeKey, a, screen, reached])

  useEffect(() => {
    if (!moved.current) return
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [screen])

  useEffect(() => {
    if (Object.keys(errors).length) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [errors])

  const set = (p: Partial<Answers>) => setA((x) => ({ ...x, ...p }))
  const text = (k: keyof Answers) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    set({ [k]: e.target.value })
  const dirty = (g: number) => saved.current[g] !== JSON.stringify(payload(a, g))

  const go = (n: number, nextErrors: Record<string, string> = {}) => {
    moved.current = true
    setScreen(n)
    setReached((r) => Math.max(r, n))
    setErrors(nextErrors)
  }

  const showErrors = (e: Record<string, string>) => {
    const at = Math.min(
      ...Object.keys(e)
        .map(screenOf)
        .filter((n) => n >= 0),
    )
    if (at !== screen) setReturnTo(null)
    go(at, e)
  }

  const save = async (g: number) => {
    const r = await api<{ redirectTo?: string }>(`/api/onboarding/candidate/${g + 1}`, {
      json: payload(a, g),
    })
    if (!r.error) {
      saved.current[g] = JSON.stringify(payload(a, g))
      return r.data ?? {}
    }
    const fields = Object.fromEntries(
      Object.entries(r.error.fields ?? {})
        .map(([k, v]) => [k.split('.')[0], v])
        .filter(([k]) => screenOf(k) >= 0),
    )
    if (r.error.code === 'VALIDATION' && Object.keys(fields).length) showErrors(fields)
    else setFailure(r.error.code === 'VALIDATION' ? r.error.message : SERVER_ERROR)
    return null
  }

  const leave = (to: string, message?: string) => {
    leaving.current = true
    if (message) {
      sessionStorage.removeItem(storeKey)
      flashNext(message)
    }
    window.location.href = to
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setFailure(null)
    const { group, fields } = SCREENS[screen]
    const here = Object.fromEntries(Object.entries(issues(a, group)).filter(([k]) => fields.includes(k)))
    if (Object.keys(here).length) return setErrors(here)
    const next = returnTo ?? screen + 1
    const due = GROUPS.filter(
      (g) => dirty(g) && (saved.current[g] || next >= SCREENS.length || g < SCREENS[next].group),
    )
    setBusy('next')
    for (const g of due) {
      const bad = issues(a, g)
      if (Object.keys(bad).length) {
        setBusy(null)
        return showErrors(bad)
      }
      const r = await save(g)
      if (!r) return setBusy(null)
      if (r.redirectTo) return leave(r.redirectTo, 'Profile saved. Next: your 60-second pitch.')
    }
    setBusy(null)
    setReturnTo(null)
    go(next)
  }

  const exitNow = async () => {
    setBusy('exit')
    const r = await api<{ redirectTo: string }>(`/api/onboarding/candidate/${SCREENS[screen].group + 1}`, {
      json: { later: true },
    })
    if (r.data) return leave(r.data.redirectTo)
    setBusy(null)
    setUnsaved(null)
    setFailure(SERVER_ERROR)
  }

  const exit = async () => {
    if (busy) return
    setFailure(null)
    setBusy('exit')
    const lines: string[] = []
    for (const g of GROUPS) {
      const touched =
        g === 2
          ? !!(a.payAmount || a.noticePeriodDays || a.workModes.length)
          : JSON.stringify(payload(a, g)) !== JSON.stringify(payload(initial, g))
      if (!touched || !dirty(g)) continue
      const bad = Object.keys(issues(a, g))
      if (bad.length) {
        lines.push(
          `${GROUP_NAME[g]} are saved together. To save them, add or fix: ${bad.map((k) => FIELD_NAME[k]).join(', ')}.`,
        )
        continue
      }
      const r = await save(g)
      if (!r) return setBusy(null)
      if (r.redirectTo) return leave('/c/home', 'Profile saved. Record your pitch when you are ready.')
    }
    if (lines.length) {
      setBusy(null)
      return setUnsaved({ lines, someSaved: saved.current.some(Boolean) })
    }
    await exitNow()
  }

  const { question } = SCREENS[screen]
  const seen = rolesSeen(a)
  const open = a.openTo === 'BOTH' ? ['IN', 'AE'] : [a.openTo]
  const other = open.find((c) => c && c !== a.country)
  const brief = (
    <Brief
      a={a}
      screen={screen}
      reached={reached}
      onEdit={(n) => {
        setReturnTo(returnTo ?? screen)
        setFailure(null)
        go(n)
      }}
    />
  )

  return (
    <div className="mx-auto max-w-[640px] lg:grid lg:max-w-none lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-xl">
      <div className="border-y border-outline bg-surface-card px-lg py-xl sm:rounded-xl sm:border sm:p-2xl">
        <div className="mb-lg flex min-h-11 items-center justify-between gap-md">
          {screen > 0 || returnTo !== null ? (
            <Button
              variant="ghost"
              size="sm"
              className="-ml-[14px]"
              onClick={() => {
                setFailure(null)
                setReturnTo(null)
                go(returnTo ?? screen - 1)
              }}
            >
              <ArrowLeft aria-hidden /> Back
            </Button>
          ) : (
            <span />
          )}
          <Button variant="ghost" size="sm" className="-mr-[14px]" loading={busy === 'exit'} onClick={exit}>
            Save and exit
          </Button>
        </div>
        <Progress step={screen + 1} labels={SCREENS.map((s) => s.label)} />
        <form ref={form} noValidate onSubmit={submit}>
          <h1
            ref={heading}
            tabIndex={-1}
            className="mb-6 font-heading text-primary outline-none focus-visible:outline-none text-h1"
          >
            {question}
          </h1>
          {failure && (
            <Banner tone="danger" className="mb-6">
              {failure}
            </Banner>
          )}
          <div className="space-y-6">
            {screen === 0 && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="First name" error={errors.firstName}>
                    {(p) => (
                      <Input
                        {...p}
                        name="firstName"
                        maxLength={40}
                        value={a.firstName}
                        onChange={text('firstName')}
                        autoComplete="given-name"
                      />
                    )}
                  </Field>
                  <Field label="Last name" error={errors.lastName}>
                    {(p) => (
                      <Input
                        {...p}
                        name="lastName"
                        maxLength={40}
                        value={a.lastName}
                        onChange={text('lastName')}
                        autoComplete="family-name"
                      />
                    )}
                  </Field>
                </div>
                <p className="text-body-md text-text-secondary">
                  Companies see your first name and last initial. They get your full name when you accept a
                  match, or sooner if you choose to share your details with them.
                </p>
              </>
            )}

            {screen === 1 && (
              <>
                <Field
                  label="Current title"
                  error={errors.currentTitle}
                  helper="For example, Backend Engineer."
                >
                  {(p) => (
                    <Input
                      {...p}
                      name="currentTitle"
                      maxLength={80}
                      value={a.currentTitle}
                      onChange={text('currentTitle')}
                      autoComplete="organization-title"
                    />
                  )}
                </Field>
                <Field label="Role family" error={errors.roleFamily}>
                  {(p) => (
                    <Select {...p} name="roleFamily" value={a.roleFamily} onChange={text('roleFamily')}>
                      <option value="">Pick one</option>
                      {ROLE_FAMILIES.map((f) => (
                        <option key={f} value={f}>
                          {ROLE_FAMILY_LABEL[f]}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label="Years of experience" error={errors.yearsExperience}>
                  {(p) => (
                    <Input
                      {...p}
                      name="yearsExperience"
                      inputMode="numeric"
                      maxLength={3}
                      value={a.yearsExperience}
                      onChange={text('yearsExperience')}
                      className="max-w-32 tabular"
                    />
                  )}
                </Field>
              </>
            )}

            {screen === 2 && (
              <>
                <Field
                  label="City"
                  error={errors.city}
                  helper="Your city changes the order of roles. It never hides one."
                >
                  {(p) => (
                    <Input
                      {...p}
                      name="city"
                      maxLength={60}
                      value={a.city}
                      onChange={text('city')}
                      autoComplete="address-level2"
                    />
                  )}
                </Field>
                <ChoiceGroup
                  legend="Country"
                  name="country"
                  error={errors.country}
                  options={[
                    { value: 'IN', label: 'India' },
                    { value: 'AE', label: 'UAE' },
                  ]}
                  value={a.country}
                  onChange={(country) =>
                    set({
                      country,
                      ...(a.payAmount ? {} : { payCurrency: country === 'AE' ? 'AED' : 'INR' }),
                    })
                  }
                />
                <ChoiceGroup
                  legend="Open to work in"
                  name="openTo"
                  columns={3}
                  error={errors.openTo}
                  options={[
                    { value: 'IN', label: 'India' },
                    { value: 'AE', label: 'UAE' },
                    { value: 'BOTH', label: 'Both' },
                  ]}
                  value={a.openTo}
                  onChange={(openTo) => set({ openTo })}
                />
                <p className="text-body-sm text-text-secondary" aria-live="polite">
                  {seen && a.openTo
                    ? `You'll see roles in ${seen}, plus remote roles from anywhere.${
                        open.includes(a.country)
                          ? ''
                          : ` Roles in ${COUNTRY[a.country]} stay in your list because you live there.`
                      }`
                    : 'These two answers decide which roles you see. Remote roles appear either way.'}
                </p>
              </>
            )}

            {screen === 3 && (
              <>
                <p className="-mt-3 text-body-md text-text-secondary">
                  Pick 1 to 8. Companies see these on your card.
                </p>
                <SkillPicker
                  value={a.skills}
                  onChange={(skills) => {
                    set({ skills })
                    setErrors({})
                  }}
                  catalog={catalog}
                  family={a.roleFamily}
                  error={errors.skills}
                />
              </>
            )}

            {screen === 4 && (
              <>
                <ChoiceGroup
                  legend="Currency"
                  name="payCurrency"
                  options={[
                    { value: 'INR', label: 'INR', hint: 'Lakh a year' },
                    { value: 'AED', label: 'AED', hint: 'Amount a month' },
                  ]}
                  value={a.payCurrency}
                  onChange={(payCurrency) => set({ payCurrency })}
                />
                <Field
                  label="Expected pay"
                  error={errors.payAmount}
                  helper="Companies see a band (In-Band, Stretch or Out-of-Band), never this number, until you accept a match."
                >
                  {(p) => (
                    <CurrencyInput
                      {...p}
                      name="payAmount"
                      autoComplete="off"
                      prefix={a.payCurrency === 'INR' ? '₹' : 'AED'}
                      suffix={a.payCurrency === 'INR' ? 'lakh a year' : 'a month'}
                      value={a.payAmount}
                      onChange={(e) => set({ payAmount: e.target.value.replace(/[^\d.]/g, '') })}
                    />
                  )}
                </Field>
                <div className="space-y-2 text-body-sm text-text-secondary">
                  {other && (
                    <p>
                      Because you&apos;re open to {COUNTRY[other]}, some roles may pay in{' '}
                      {other === 'AE' ? 'AED' : 'INR'}. We convert your number to compare them.
                    </p>
                  )}
                  <p>
                    Pay changes the order of your roles and never hides one. Company decks leave you out if
                    you ask for more than 15% above their maximum, unless the company changes that filter.
                  </p>
                </div>
              </>
            )}

            {screen === 5 && (
              <>
                <ChoiceGroup
                  legend="Notice period"
                  name="noticePeriodDays"
                  error={errors.noticePeriodDays}
                  options={NOTICE_OPTIONS.map((n) => ({ value: String(n), label: noticeLabel(n) }))}
                  value={a.noticePeriodDays}
                  onChange={(noticePeriodDays) => set({ noticePeriodDays })}
                />
                <ChoiceGroup
                  legend="Work modes"
                  name="workModes"
                  type="checkbox"
                  columns={3}
                  error={errors.workModes}
                  helper="Pick every way of working that suits you."
                  options={WORK_MODE_OPTIONS}
                  value={a.workModes}
                  onChange={(m) =>
                    set({
                      workModes: a.workModes.includes(m)
                        ? a.workModes.filter((x) => x !== m)
                        : [...a.workModes, m],
                    })
                  }
                />
                <p className="text-body-sm text-text-secondary">
                  Both answers change the order of your roles and never hide one. Companies can filter their
                  own list by notice period.
                </p>
              </>
            )}
          </div>
          <Button type="submit" size="lg" full className="mt-8" loading={busy === 'next'}>
            {returnTo !== null
              ? 'Update and return'
              : screen === SCREENS.length - 1
                ? 'Finish and record my pitch'
                : 'Continue'}
          </Button>
        </form>
        <details className="mt-xl border-t border-outline lg:hidden">
          <summary className="flex min-h-14 cursor-pointer items-center text-label-md text-primary">
            <span className="flex-1">What companies will see</span>
            <span className="text-body-sm font-normal text-text-secondary">Review</span>
          </summary>
          {brief}
        </details>
      </div>

      <aside className="hidden lg:block" aria-label="Your brief">
        <div className="sticky top-6 rounded-xl border border-outline bg-surface-card p-xl">
          <h2 className="mb-2 text-h2 text-primary">What companies will see</h2>
          {brief}
        </div>
      </aside>

      <Sheet
        open={!!unsaved}
        onOpenChange={(o) => !o && setUnsaved(null)}
        title="Some answers can't be saved yet"
        footer={
          <>
            <Button variant="secondary" loading={busy === 'exit'} onClick={exitNow}>
              Exit anyway
            </Button>
            <Button onClick={() => setUnsaved(null)}>Keep going</Button>
          </>
        }
        description={
          <>
            {unsaved?.lines.join(' ')} {unsaved?.someSaved && 'Your earlier answers are saved. '}
            If you exit now, the unsaved ones stay in this browser tab only. Close the tab and you&apos;ll
            enter them again.
          </>
        }
      />
    </div>
  )
}
