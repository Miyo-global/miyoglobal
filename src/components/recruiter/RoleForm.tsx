'use client'

import { useEffect, useMemo, useState } from 'react'
import { CircleCheck, CircleX, Lock, Plus, X } from '@/components/icons'
import { RoleCard } from '@/components/domain/RoleCard'
import { Button } from '@/components/ui/Button'
import { CurrencyInput, ErrorSummary, Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { flashNext } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatPayRange, payToMinor } from '@/lib/money'
import { copyWarnings, publishErrors } from '@/lib/schemas/role'
import {
  EMPLOYMENT_LABEL,
  EMPLOYMENT_TYPES,
  NOTICE_OPTIONS,
  ROLE_FAMILIES,
  ROLE_FAMILY_LABEL,
  SENIORITIES,
  SENIORITY_LABEL,
  SKILL_LEVEL_LABEL,
} from '@/lib/types'
import type { RoleCardView } from '@/lib/views'

export type RoleFormValue = {
  title: string
  roleFamily: string
  seniority: string
  employmentType: string
  contractMonths: number | null
  openings: number
  hiringManagerId: string
  requiredSkills: { skillId: string; minLevel: number }[]
  niceSkills: string[]
  payCurrency: string
  payPeriod: string
  payMin: number
  payMax: number
  city: string
  country: string
  workMode: string
  noticeMaxDays: number
  summary: string
  responsibilities: string[]
  mustHaves: string[]
  niceToHaves: string[]
  asyncQuestions: string[]
}

type Props = {
  roleId?: string
  status?: string
  initial: RoleFormValue
  catalog: { id: string; name: string }[]
  members: { id: string; name: string }[]
  company: { name: string; monogram: string; tier: string; reliability: number | null; verified: boolean }
  asyncAllowed: boolean
  publishBlock: string | null
  publishChecks?: {
    verified: boolean
    canPublish: boolean
    open: number
    limit: number
    planName: string
    thisOpen: boolean
  }
}

const SECTIONS = [
  { n: 1, label: 'Basics' },
  { n: 2, label: 'Skills' },
  { n: 3, label: 'Pay & location' },
  { n: 4, label: 'Details' },
] as const

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-sm text-body-sm">
      {ok ? (
        <CircleCheck size={16} strokeWidth={1.75} className="mt-[2px] shrink-0 text-success" aria-hidden />
      ) : (
        <CircleX size={16} strokeWidth={1.75} className="mt-[2px] shrink-0 text-danger" aria-hidden />
      )}
      <span className="text-on-surface">
        <span className="sr-only">{ok ? 'Done: ' : 'Needed: '}</span>
        {children}
      </span>
    </li>
  )
}

function Lines({
  label,
  items,
  max,
  onChange,
  id,
}: {
  label: string
  items: string[]
  max: number
  onChange: (v: string[]) => void
  id: string
}) {
  return (
    <fieldset id={id}>
      <legend className="mb-1.5 text-label-md text-on-surface">
        {label}{' '}
        <span className="font-mono text-text-secondary">
          ({items.length}/{max})
        </span>
      </legend>
      <div className="space-y-2">
        {items.map((v, i) => (
          <div key={i} className="flex gap-2">
            <Input
              aria-label={`${label} ${i + 1}`}
              value={v}
              maxLength={120}
              onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
            />
            <button
              type="button"
              aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}
              className="flex h-10 w-10 shrink-0 items-center justify-center text-text-secondary"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        ))}
        {items.length < max && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...items, ''])}>
            <Plus size={16} strokeWidth={1.5} /> Add a line
          </Button>
        )}
      </div>
    </fieldset>
  )
}

export function RoleForm({
  roleId,
  status,
  initial,
  catalog,
  members,
  company,
  asyncAllowed,
  publishBlock,
  publishChecks,
}: Props) {
  const [v, setV] = useState<RoleFormValue>(initial)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState<null | 'draft' | 'publish'>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [tab, setTab] = useState<'form' | 'preview'>('form')
  const [addSkill, setAddSkill] = useState('')
  const [addNice, setAddNice] = useState('')

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const set = <K extends keyof RoleFormValue>(k: K, val: RoleFormValue[K]) => {
    setV((x) => ({ ...x, [k]: val }))
    setDirty(true)
  }
  const name = (id: string) => catalog.find((c) => c.id === id)?.name ?? ''
  const done: Record<number, boolean> = {
    1: !!v.title.trim() && !!v.hiringManagerId,
    2: v.requiredSkills.length > 0,
    3: Number(v.payMin) > 0 && Number(v.payMax) >= Number(v.payMin) && !!v.city.trim(),
    4: !!v.summary.trim(),
  }

  const warnings = useMemo(
    () => copyWarnings([v.title, v.summary, ...v.responsibilities, ...v.mustHaves, ...v.niceToHaves]),
    [v],
  )
  const unit =
    v.payCurrency === 'INR' && v.payPeriod === 'YEAR' ? 'LPA' : v.payPeriod === 'YEAR' ? 'a year' : 'a month'

  const preview: RoleCardView = {
    roleId: roleId ?? 'new',
    ref: roleId ? '' : 'MG-new',
    title: v.title || 'Role title',
    company: {
      id: '',
      name: company.name,
      monogram: company.monogram,
      tier: company.tier,
      tierTooltip: '',
      reliability: company.reliability,
    },
    city: v.city || 'City',
    country: v.country,
    workMode: v.workMode,
    payRange:
      v.payMin && v.payMax
        ? formatPayRange(
            v.payCurrency === 'INR' && v.payPeriod === 'YEAR'
              ? payToMinor(v.payMin, 'INR', 'LPA')
              : payToMinor(v.payMin, v.payCurrency as 'INR', 'MONTH'),
            v.payCurrency === 'INR' && v.payPeriod === 'YEAR'
              ? payToMinor(v.payMax, 'INR', 'LPA')
              : payToMinor(v.payMax, v.payCurrency as 'INR', 'MONTH'),
            v.payCurrency as 'INR',
            v.payPeriod as 'YEAR',
          )
        : 'Pay band not set',
    paidInNote: v.payCurrency === 'AED' && v.country === 'IN' ? 'Paid in AED' : null,
    skills: [
      ...v.requiredSkills.map((s) => ({
        name: name(s.skillId),
        required: true,
        minLevel: s.minLevel,
        mine: false,
      })),
      ...v.niceSkills.map((id) => ({ name: name(id), required: false, minLevel: 1, mine: false })),
    ],
    noticeMaxDays: v.noticeMaxDays,
    summary: v.summary || 'Two-line summary of the work.',
    employmentType: v.employmentType,
    responsibilities: [],
    mustHaves: [],
    niceToHaves: [],
  }

  const save = async (): Promise<string | null> => {
    setServerError(null)
    const payload = {
      ...v,
      responsibilities: v.responsibilities.filter((x) => x.trim()),
      mustHaves: v.mustHaves.filter((x) => x.trim()),
      niceToHaves: v.niceToHaves.filter((x) => x.trim()),
      asyncQuestions: v.asyncQuestions.filter((x) => x.trim()),
    }
    const r = roleId
      ? await api<{ rerank: boolean; affected: string[] }>(`/api/roles/${roleId}`, {
          method: 'PATCH',
          json: payload,
        })
      : await api<{ id: string; ref: string }>('/api/roles', { json: payload })
    if (r.error) {
      setErrors(r.error.fields ?? {})
      setServerError(r.error.message)
      return null
    }
    setDirty(false)
    const d = r.data as { id?: string; rerank?: boolean; affected?: string[] }
    if (d.rerank)
      flashNext(
        `Saved. Your deck is re-ranked for the new pay band.${d.affected?.length ? ` Pending requests above the new band: ${d.affected.join(', ')}.` : ''}`,
      )
    return roleId ?? d.id ?? null
  }

  const draft = async () => {
    setBusy('draft')
    const id = await save()
    setBusy(null)
    if (id) {
      if (!roleId) flashNext('Role saved as draft.')
      else if (!sessionStorage.getItem('miyo_flash')) flashNext('Role saved.')
      window.location.href = `/r/roles/${id}`
    }
  }

  const publish = async () => {
    const e = publishErrors({
      title: v.title,
      requiredSkills: v.requiredSkills,
      payMin: Number(v.payMin),
      payMax: Number(v.payMax),
      city: v.city,
      summary: v.summary,
    })
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy('publish')
    const id = await save()
    if (!id) return setBusy(null)
    const r = await api(`/api/roles/${id}/publish`, { method: 'POST' })
    setBusy(null)
    if (r.error) {
      setServerError(r.error.message)
      if (!roleId) window.history.replaceState(null, '', `/r/roles/${id}/edit`)
      return
    }
    flashNext('Role published. It is in candidate decks now.')
    window.location.href = `/r/roles/${id}`
  }

  const errorList = Object.entries(errors).map(([field, message]) => ({ field: `rf-${field}`, message }))

  return (
    <div>
      <div
        className="mb-4 flex gap-1 rounded border border-outline bg-surface-card p-1 lg:hidden"
        role="tablist"
      >
        {(['form', 'preview'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'h-9 flex-1 rounded-sm text-body-sm font-medium',
              tab === t ? 'bg-primary text-on-primary' : 'text-on-surface',
            )}
          >
            {t === 'form' ? 'Form' : 'Preview'}
          </button>
        ))}
      </div>
      <div className="grid gap-xl lg:grid-cols-[minmax(0,640px)_400px]">
        <form
          noValidate
          className={cn('flex flex-col gap-xl', tab === 'preview' && 'hidden lg:block')}
          onSubmit={(e) => e.preventDefault()}
        >
          <nav
            aria-label="Role form sections"
            className="rounded-md border border-outline bg-surface-card p-sm"
          >
            <ol className="grid grid-cols-2 gap-xs sm:grid-cols-4">
              {SECTIONS.map((x) => (
                <li key={x.n}>
                  <a
                    href={`#rf-sec-${x.n}`}
                    className="flex min-h-[44px] items-center gap-sm rounded px-sm text-label-md text-on-surface hover:bg-surface-container"
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-mono-sm',
                        done[x.n]
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-surface-container text-text-secondary',
                      )}
                      aria-hidden
                    >
                      {done[x.n] ? '✓' : x.n}
                    </span>
                    {x.label}
                    <span className="sr-only">{done[x.n] ? ', complete' : ', not complete'}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <ErrorSummary errors={errorList} />
          {serverError && <Banner tone="danger">{serverError}</Banner>}
          {warnings.length > 0 && (
            <Banner tone="warning" title="Wording that reads badly">
              <ul className="list-disc pl-5">
                {warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </Banner>
          )}
          <section
            id="rf-sec-1"
            className="flex scroll-mt-24 flex-col gap-lg rounded-md border border-outline bg-surface-card p-lg sm:p-xl"
          >
            <div>
              <h2 className="text-title-md text-primary">1. Basics</h2>
              <p className="text-body-sm text-text-secondary">What the role is and who decides.</p>
            </div>
            <Field
              id="rf-title"
              label="Role title"
              counter={{ value: v.title.length, max: 70 }}
              error={errors.title}
            >
              {(p) => (
                <Input
                  {...p}
                  value={v.title}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="e.g. Senior React Developer"
                />
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Role family">
                {(p) => (
                  <Select {...p} value={v.roleFamily} onChange={(e) => set('roleFamily', e.target.value)}>
                    {ROLE_FAMILIES.map((f) => (
                      <option key={f} value={f}>
                        {ROLE_FAMILY_LABEL[f]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Seniority">
                {(p) => (
                  <Select {...p} value={v.seniority} onChange={(e) => set('seniority', e.target.value)}>
                    {SENIORITIES.map((s) => (
                      <option key={s} value={s}>
                        {SENIORITY_LABEL[s]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Employment type">
                {(p) => (
                  <Select
                    {...p}
                    value={v.employmentType}
                    onChange={(e) => set('employmentType', e.target.value)}
                  >
                    {EMPLOYMENT_TYPES.map((s) => (
                      <option key={s} value={s}>
                        {EMPLOYMENT_LABEL[s]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              {v.employmentType === 'CONTRACT' ? (
                <Field label="Contract months">
                  {(p) => (
                    <Input
                      {...p}
                      inputMode="numeric"
                      className="font-mono"
                      value={v.contractMonths ?? ''}
                      onChange={(e) =>
                        set('contractMonths', Number(e.target.value.replace(/\D/g, '')) || null)
                      }
                    />
                  )}
                </Field>
              ) : (
                <Field label="Openings" error={errors.openings}>
                  {(p) => (
                    <Input
                      {...p}
                      inputMode="numeric"
                      className="font-mono"
                      value={v.openings}
                      onChange={(e) => set('openings', Number(e.target.value.replace(/\D/g, '')) || 1)}
                    />
                  )}
                </Field>
              )}
              <Field label="Hiring manager">
                {(p) => (
                  <Select
                    {...p}
                    value={v.hiringManagerId}
                    onChange={(e) => set('hiringManagerId', e.target.value)}
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          </section>

          <section
            id="rf-sec-2"
            className="flex scroll-mt-24 flex-col gap-lg rounded-md border border-outline bg-surface-card p-lg sm:p-xl"
          >
            <div>
              <h2 className="text-title-md text-primary">2. Required &amp; preferred skills</h2>
              <p className="text-body-sm text-text-secondary">
                Required skills drive the ranking. Pick 1 to 6 with a minimum level.
              </p>
            </div>
            <div id="rf-requiredSkills" className="space-y-2">
              {v.requiredSkills.map((s, i) => (
                <div key={s.skillId} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-body-md text-on-surface">
                    {name(s.skillId)}
                  </span>
                  <Select
                    aria-label={`${name(s.skillId)} minimum level`}
                    className="h-9 w-44"
                    value={s.minLevel}
                    onChange={(e) =>
                      set(
                        'requiredSkills',
                        v.requiredSkills.map((x, j) =>
                          j === i ? { ...x, minLevel: Number(e.target.value) } : x,
                        ),
                      )
                    }
                  >
                    {[1, 2, 3, 4, 5].map((l) => (
                      <option key={l} value={l}>
                        At least {l} {SKILL_LEVEL_LABEL[l]}
                      </option>
                    ))}
                  </Select>
                  <button
                    type="button"
                    aria-label={`Remove ${name(s.skillId)}`}
                    className="flex h-9 w-9 items-center justify-center text-text-secondary"
                    onClick={() =>
                      set(
                        'requiredSkills',
                        v.requiredSkills.filter((_, j) => j !== i),
                      )
                    }
                  >
                    <X size={16} strokeWidth={1.5} />
                  </button>
                </div>
              ))}
              {errors.requiredSkills && <p className="text-body-sm text-danger">{errors.requiredSkills}</p>}
              {v.requiredSkills.length < 6 && (
                <div className="flex gap-2">
                  <Select
                    aria-label="Add a required skill"
                    value={addSkill}
                    onChange={(e) => setAddSkill(e.target.value)}
                  >
                    <option value="">Add a required skill</option>
                    {catalog
                      .filter(
                        (c) =>
                          !v.requiredSkills.some((s) => s.skillId === c.id) && !v.niceSkills.includes(c.id),
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </Select>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!addSkill}
                    onClick={() => {
                      set('requiredSkills', [...v.requiredSkills, { skillId: addSkill, minLevel: 3 }])
                      setAddSkill('')
                    }}
                  >
                    Add
                  </Button>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-label-md text-on-surface">Nice to have ({v.niceSkills.length}/4)</p>
              <div className="flex flex-wrap gap-2">
                {v.niceSkills.map((id) => (
                  <span
                    key={id}
                    className="inline-flex h-8 items-center gap-1 rounded-sm border border-outline bg-surface-card pl-2 text-label-md"
                  >
                    {name(id)}
                    <button
                      type="button"
                      aria-label={`Remove ${name(id)}`}
                      className="flex h-8 w-8 items-center justify-center"
                      onClick={() =>
                        set(
                          'niceSkills',
                          v.niceSkills.filter((x) => x !== id),
                        )
                      }
                    >
                      <X size={14} strokeWidth={1.5} />
                    </button>
                  </span>
                ))}
              </div>
              {v.niceSkills.length < 4 && (
                <div className="flex gap-2">
                  <Select
                    aria-label="Add a nice-to-have skill"
                    value={addNice}
                    onChange={(e) => setAddNice(e.target.value)}
                  >
                    <option value="">Add a nice-to-have skill</option>
                    {catalog
                      .filter(
                        (c) =>
                          !v.requiredSkills.some((s) => s.skillId === c.id) && !v.niceSkills.includes(c.id),
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </Select>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!addNice}
                    onClick={() => {
                      set('niceSkills', [...v.niceSkills, addNice])
                      setAddNice('')
                    }}
                  >
                    Add
                  </Button>
                </div>
              )}
            </div>
          </section>

          <section
            id="rf-sec-3"
            className="flex scroll-mt-24 flex-col gap-lg rounded-md border border-outline bg-surface-card p-lg sm:p-xl"
          >
            <div>
              <h2 className="text-title-md text-primary">3. Pay &amp; location</h2>
              <p className="text-body-sm text-text-secondary">
                Candidates see the exact range. You see each candidate&apos;s band only.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Currency">
                {(p) => (
                  <Select
                    {...p}
                    value={v.payCurrency}
                    onChange={(e) =>
                      setV({
                        ...v,
                        payCurrency: e.target.value,
                        payPeriod: e.target.value === 'INR' ? 'YEAR' : 'MONTH',
                      })
                    }
                  >
                    <option value="INR">INR</option>
                    <option value="AED">AED</option>
                  </Select>
                )}
              </Field>
              <Field label="Period">
                {(p) => (
                  <Select {...p} value={v.payPeriod} onChange={(e) => set('payPeriod', e.target.value)}>
                    <option value="YEAR">Per year</option>
                    <option value="MONTH">Per month</option>
                  </Select>
                )}
              </Field>
              <Field
                id="rf-payMin"
                label="Pay from"
                error={errors.payMin}
                helper={
                  v.payCurrency === 'INR' && v.payPeriod === 'YEAR'
                    ? 'In lakh, e.g. 24 for ₹24 LPA'
                    : undefined
                }
              >
                {(p) => (
                  <CurrencyInput
                    {...p}
                    prefix={v.payCurrency === 'INR' ? '₹' : 'AED'}
                    suffix={unit}
                    value={v.payMin || ''}
                    onChange={(e) => set('payMin', Number(e.target.value.replace(/[^\d.]/g, '')) || 0)}
                  />
                )}
              </Field>
              <Field id="rf-payMax" label="Pay to" error={errors.payMax} helper="At most twice the minimum.">
                {(p) => (
                  <CurrencyInput
                    {...p}
                    prefix={v.payCurrency === 'INR' ? '₹' : 'AED'}
                    suffix={unit}
                    value={v.payMax || ''}
                    onChange={(e) => set('payMax', Number(e.target.value.replace(/[^\d.]/g, '')) || 0)}
                  />
                )}
              </Field>
              <Field id="rf-city" label="City" error={errors.city}>
                {(p) => <Input {...p} value={v.city} onChange={(e) => set('city', e.target.value)} />}
              </Field>
              <Field label="Country">
                {(p) => (
                  <Select {...p} value={v.country} onChange={(e) => set('country', e.target.value)}>
                    <option value="IN">India</option>
                    <option value="AE">UAE</option>
                  </Select>
                )}
              </Field>
              <Field label="Work mode">
                {(p) => (
                  <Select {...p} value={v.workMode} onChange={(e) => set('workMode', e.target.value)}>
                    <option value="ONSITE">Onsite</option>
                    <option value="HYBRID">Hybrid</option>
                    <option value="REMOTE">Remote</option>
                  </Select>
                )}
              </Field>
              <Field label="Maximum notice">
                {(p) => (
                  <Select
                    {...p}
                    value={v.noticeMaxDays}
                    onChange={(e) => set('noticeMaxDays', Number(e.target.value))}
                  >
                    {NOTICE_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n === 0 ? 'Immediate' : `${n} days`}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          </section>

          <section
            id="rf-sec-4"
            className="flex scroll-mt-24 flex-col gap-lg rounded-md border border-outline bg-surface-card p-lg sm:p-xl"
          >
            <div>
              <h2 className="text-title-md text-primary">4. Details</h2>
              <p className="text-body-sm text-text-secondary">Short and specific. One line each.</p>
            </div>
            <Field
              id="rf-summary"
              label="Summary"
              counter={{ value: v.summary.length, max: 280 }}
              error={errors.summary}
            >
              {(p) => (
                <Textarea
                  {...p}
                  value={v.summary}
                  onChange={(e) => set('summary', e.target.value)}
                  rows={3}
                />
              )}
            </Field>
            <Lines
              id="rf-responsibilities"
              label="Responsibilities"
              items={v.responsibilities}
              max={6}
              onChange={(x) => set('responsibilities', x)}
            />
            <Lines
              id="rf-mustHaves"
              label="Must-haves"
              items={v.mustHaves}
              max={6}
              onChange={(x) => set('mustHaves', x)}
            />
            <Lines
              id="rf-niceToHaves"
              label="Nice-to-haves"
              items={v.niceToHaves}
              max={4}
              onChange={(x) => set('niceToHaves', x)}
            />
            {asyncAllowed ? (
              <Lines
                id="rf-asyncQuestions"
                label="Async video questions"
                items={v.asyncQuestions}
                max={2}
                onChange={(x) => set('asyncQuestions', x)}
              />
            ) : (
              <p className="flex items-center gap-2 text-body-sm text-text-secondary">
                <Lock size={16} strokeWidth={1.5} /> Async video questions are on Growth and Team.
              </p>
            )}
          </section>

          <div className="sticky bottom-0 flex flex-col justify-end gap-sm border-t border-outline bg-surface py-lg sm:flex-row">
            <Button type="button" variant="secondary" size="lg" loading={busy === 'draft'} onClick={draft}>
              Save draft
            </Button>
            <Button
              type="button"
              size="lg"
              loading={busy === 'publish'}
              disabledReason={publishBlock}
              onClick={publish}
            >
              {status === 'OPEN' ? 'Save and keep open' : 'Publish role'}
            </Button>
          </div>
        </form>
        <aside className={cn('lg:sticky lg:top-6 lg:self-start', tab === 'form' && 'hidden lg:block')}>
          {publishChecks && status !== 'OPEN' && (
            <div
              className="mb-lg rounded-md border border-outline bg-surface-card p-lg"
              data-testid="publish-checklist"
            >
              <h2 className="text-title-md text-primary">Before you publish</h2>
              <ul className="mt-sm flex flex-col gap-sm">
                <Check ok={publishChecks.verified}>
                  {publishChecks.verified ? 'Company verified' : 'Verify your company to publish roles.'}
                </Check>
                <Check ok={publishChecks.canPublish}>
                  {publishChecks.canPublish
                    ? 'You can publish roles'
                    : 'Ask the company owner for a seat to publish roles.'}
                </Check>
                <Check
                  ok={
                    publishChecks.thisOpen ||
                    publishChecks.limit === -1 ||
                    publishChecks.open < publishChecks.limit
                  }
                >
                  Open roles:{' '}
                  <span className="font-mono">
                    {publishChecks.open} of {publishChecks.limit === -1 ? 'unlimited' : publishChecks.limit}
                  </span>{' '}
                  on {publishChecks.planName}
                  {publishChecks.limit !== -1 &&
                    publishChecks.open >= publishChecks.limit &&
                    !publishChecks.thisOpen && (
                      <>
                        {' '}
                        ·{' '}
                        <a href="/r/billing?change=1" className="text-primary underline">
                          Change plan
                        </a>
                      </>
                    )}
                </Check>
                {SECTIONS.map((x) => (
                  <Check key={x.n} ok={done[x.n]}>
                    {x.label} {done[x.n] ? 'complete' : 'needs filling in'}
                  </Check>
                ))}
              </ul>
            </div>
          )}
          <p className="mb-sm font-mono text-mono-sm uppercase text-on-gold-container">
            Live candidate card preview
          </p>
          <RoleCard role={preview} />
        </aside>
      </div>
    </div>
  )
}
