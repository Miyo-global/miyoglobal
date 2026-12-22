'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, CircleCheck, CircleX, Lock, Plus, X } from '@/components/icons'
import { RoleCard } from '@/components/domain/RoleCard'
import { Button, LinkButton } from '@/components/ui/Button'
import { CurrencyInput, ErrorSummary, Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Banner } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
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
  { n: 1, label: 'Basics', hint: 'What the role is and who decides.' },
  { n: 2, label: 'Skills', hint: 'Required skills drive the ranking. Pick 1 to 6 with a minimum level.' },
  {
    n: 3,
    label: 'Pay & location',
    hint: 'Candidates see the exact range and work mode. You see each candidate’s band only.',
  },
  { n: 4, label: 'Details', hint: 'Short and specific. One line each.' },
] as const

const MODE_LABEL: Record<string, string> = { ONSITE: 'Onsite', HYBRID: 'Hybrid', REMOTE: 'Remote' }

const FIELD_LABEL: Record<keyof RoleFormValue, string> = {
  title: 'Role title',
  roleFamily: 'Role family',
  seniority: 'Seniority',
  employmentType: 'Employment type',
  contractMonths: 'Contract months',
  openings: 'Openings',
  hiringManagerId: 'Hiring manager',
  requiredSkills: 'Required skills',
  niceSkills: 'Nice-to-have skills',
  payCurrency: 'Currency',
  payPeriod: 'Pay period',
  payMin: 'Pay from',
  payMax: 'Pay to',
  city: 'City',
  country: 'Country',
  workMode: 'Work mode',
  noticeMaxDays: 'Maximum notice',
  summary: 'Summary',
  responsibilities: 'Responsibilities',
  mustHaves: 'Must-haves',
  niceToHaves: 'Nice-to-haves',
  asyncQuestions: 'Async video questions',
}

/** What a change to a live role does, so the person can review it before saving. */
const IMPACT: [string, (keyof RoleFormValue)[]][] = [
  [
    'Your deck is re-ranked for the new pay band. Pending requests stay open.',
    ['payMin', 'payMax', 'payCurrency', 'payPeriod'],
  ],
  [
    'Who appears in your deck can change.',
    [
      'requiredSkills',
      'niceSkills',
      'seniority',
      'noticeMaxDays',
      'workMode',
      'city',
      'country',
      'roleFamily',
    ],
  ],
  [
    'Candidates see the new wording on the role card straight away.',
    ['title', 'summary', 'responsibilities', 'mustHaves', 'niceToHaves', 'employmentType'],
  ],
]

const clean = (v: RoleFormValue) => ({
  ...v,
  responsibilities: v.responsibilities.filter((x) => x.trim()),
  mustHaves: v.mustHaves.filter((x) => x.trim()),
  niceToHaves: v.niceToHaves.filter((x) => x.trim()),
  asyncQuestions: v.asyncQuestions.filter((x) => x.trim()),
})

function CheckItem({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-sm text-body-sm">
      {ok ? (
        <CircleCheck size={18} strokeWidth={1.8} className="mt-[1px] shrink-0 text-success" aria-hidden />
      ) : (
        <CircleX size={18} strokeWidth={1.8} className="mt-[1px] shrink-0 text-danger" aria-hidden />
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
      <legend className="mb-[7px] text-label-md text-on-surface">
        {label}{' '}
        <span className="tabular font-normal text-text-secondary">
          ({items.length}/{max})
        </span>
      </legend>
      <div className="space-y-sm">
        {items.map((v, i) => (
          <div key={i} className="flex gap-xs">
            <Input
              aria-label={`${label} ${i + 1}`}
              value={v}
              maxLength={120}
              onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
            />
            <button
              type="button"
              aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}
              className="grid size-12 shrink-0 place-items-center rounded-[10px] text-text-secondary hover:bg-surface-container hover:text-primary"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
            >
              <X size={18} strokeWidth={1.8} />
            </button>
          </div>
        ))}
        {items.length < max && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...items, ''])}>
            <Plus /> Add a line
          </Button>
        )}
      </div>
    </fieldset>
  )
}

function Stage({
  n,
  done,
  children,
}: {
  n: (typeof SECTIONS)[number]['n']
  done: boolean
  children: React.ReactNode
}) {
  const s = SECTIONS[n - 1]
  return (
    <section
      id={`rf-sec-${n}`}
      aria-labelledby={`rf-sec-${n}-title`}
      className="flex scroll-mt-24 flex-col gap-lg rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]"
    >
      <div className="flex items-start gap-md">
        <span
          aria-hidden
          className={cn(
            'tabular grid size-8 shrink-0 place-items-center rounded-full text-label-md',
            done
              ? 'bg-success-container text-on-success-container'
              : 'bg-surface-container text-text-secondary',
          )}
        >
          {done ? <Check size={16} strokeWidth={2.4} /> : n}
        </span>
        <div className="min-w-0">
          <h2 id={`rf-sec-${n}-title`} className="font-heading text-h3 text-primary">
            {n}. {s.label}
            <span className="sr-only">{done ? ', complete' : ', not complete'}</span>
          </h2>
          <p className="text-body-sm text-text-secondary">{s.hint}</p>
        </div>
      </div>
      {children}
    </section>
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
  // A new role that saved but failed to publish keeps its id, so trying again updates it.
  const savedId = useRef(roleId)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [attempted, setAttempted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [tab, setTab] = useState<'form' | 'preview'>('form')
  const [addSkill, setAddSkill] = useState('')
  const [addNice, setAddNice] = useState('')
  const [review, setReview] = useState(false)
  const live = status === 'OPEN'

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
    if (serverErrors[k])
      setServerErrors((e) => {
        const n = { ...e }
        delete n[k]
        return n
      })
  }
  const name = (id: string) => catalog.find((c) => c.id === id)?.name ?? ''
  const done: Record<number, boolean> = {
    1: !!v.title.trim() && !!v.hiringManagerId,
    2: v.requiredSkills.length > 0,
    3: Number(v.payMin) > 0 && Number(v.payMax) >= Number(v.payMin) && !!v.city.trim(),
    4: !!v.summary.trim(),
  }
  const checkErrors = () =>
    publishErrors({
      title: v.title,
      requiredSkills: v.requiredSkills,
      payMin: Number(v.payMin),
      payMax: Number(v.payMax),
      city: v.city,
      summary: v.summary,
    })
  // After the first publish attempt, errors update as the person types, so a fixed field clears at once.
  const errors: Record<string, string> = { ...serverErrors, ...(attempted ? checkErrors() : {}) }

  const warnings = useMemo(
    () => copyWarnings([v.title, v.summary, ...v.responsibilities, ...v.mustHaves, ...v.niceToHaves]),
    [v],
  )
  const unit =
    v.payCurrency === 'INR' && v.payPeriod === 'YEAR' ? 'LPA' : v.payPeriod === 'YEAR' ? 'a year' : 'a month'

  const payRange = (x: RoleFormValue) =>
    x.payMin && x.payMax
      ? formatPayRange(
          x.payCurrency === 'INR' && x.payPeriod === 'YEAR'
            ? payToMinor(x.payMin, 'INR', 'LPA')
            : payToMinor(x.payMin, x.payCurrency as 'INR', 'MONTH'),
          x.payCurrency === 'INR' && x.payPeriod === 'YEAR'
            ? payToMinor(x.payMax, 'INR', 'LPA')
            : payToMinor(x.payMax, x.payCurrency as 'INR', 'MONTH'),
          x.payCurrency as 'INR',
          x.payPeriod as 'YEAR',
        )
      : 'Pay band not set'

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
    payRange: payRange(v),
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

  // Changes against the saved role, for the review step on a live role.
  const changes = useMemo(() => {
    if (!roleId) return []
    const a = clean(initial)
    const b = clean(v)
    return (Object.keys(FIELD_LABEL) as (keyof RoleFormValue)[]).filter(
      (k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]),
    )
  }, [initial, v, roleId])
  const show = (k: keyof RoleFormValue, x: RoleFormValue): string => {
    const val = x[k]
    if (k === 'payMin' || k === 'payMax' || k === 'payCurrency' || k === 'payPeriod') return payRange(x)
    if (k === 'roleFamily') return ROLE_FAMILY_LABEL[val as keyof typeof ROLE_FAMILY_LABEL] ?? String(val)
    if (k === 'seniority') return SENIORITY_LABEL[val as keyof typeof SENIORITY_LABEL] ?? String(val)
    if (k === 'employmentType') return EMPLOYMENT_LABEL[val as keyof typeof EMPLOYMENT_LABEL] ?? String(val)
    if (k === 'workMode') return MODE_LABEL[val as string] ?? String(val)
    if (k === 'country') return val === 'AE' ? 'UAE' : 'India'
    if (k === 'noticeMaxDays') return val === 0 ? 'Immediate' : `${val} days`
    if (k === 'hiringManagerId') return members.find((m) => m.id === val)?.name ?? 'Not set'
    if (k === 'requiredSkills') return x.requiredSkills.map((s) => name(s.skillId)).join(', ') || 'None'
    if (k === 'niceSkills') return x.niceSkills.map(name).join(', ') || 'None'
    if (Array.isArray(val)) {
      const n = val.filter((l) => String(l).trim()).length
      return `${n} ${n === 1 ? 'line' : 'lines'}`
    }
    return val === null || val === '' ? 'Empty' : String(val)
  }
  // Pay fields are shown once as a range.
  const shownChanges = changes.filter(
    (k) => !k.startsWith('pay') || changes.find((c) => c.startsWith('pay')) === k,
  )
  const impacts = IMPACT.filter(([, keys]) => keys.some((k) => changes.includes(k))).map(([t]) => t)

  const save = async (): Promise<string | null> => {
    setServerError(null)
    const payload = clean(v)
    const id = savedId.current
    const r = id
      ? await api<{ rerank: boolean; affected: string[] }>(`/api/roles/${id}`, {
          method: 'PATCH',
          json: payload,
        })
      : await api<{ id: string; ref: string }>('/api/roles', { json: payload })
    if (r.error) {
      setServerErrors(r.error.fields ?? {})
      setServerError(r.error.message)
      return null
    }
    setDirty(false)
    const d = r.data as { id?: string; rerank?: boolean; affected?: string[] }
    if (d.rerank)
      flashNext(
        `Saved. Your deck is re-ranked for the new pay band.${d.affected?.length ? ` Pending requests above the new band: ${d.affected.join(', ')}.` : ''}`,
      )
    savedId.current = id ?? d.id
    return savedId.current ?? null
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

  const valid = () => {
    setAttempted(true)
    return !Object.keys(checkErrors()).length
  }

  const publish = async () => {
    if (!valid()) return
    setReview(false)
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
  const limitOk =
    !!publishChecks &&
    (publishChecks.thisOpen || publishChecks.limit === -1 || publishChecks.open < publishChecks.limit)

  return (
    <div>
      <div
        className="mb-lg grid grid-cols-2 gap-xs rounded-[12px] border border-outline bg-surface-card p-xs lg:hidden"
        role="tablist"
        aria-label="Form or preview"
      >
        {(['form', 'preview'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'min-h-[44px] rounded-[9px] text-label-md',
              tab === t ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-surface',
            )}
          >
            {t === 'form' ? 'Form' : 'Preview'}
          </button>
        ))}
      </div>
      <div className="grid gap-xl lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
        <form
          noValidate
          className={cn('flex min-w-0 flex-col gap-lg', tab === 'preview' && 'hidden lg:flex')}
          onSubmit={(e) => e.preventDefault()}
        >
          <nav aria-label="Role form sections">
            <ol className="grid grid-cols-2 gap-xs rounded-xl border border-outline bg-surface-card p-xs sm:grid-cols-4">
              {SECTIONS.map((x) => (
                <li key={x.n}>
                  <a
                    href={`#rf-sec-${x.n}`}
                    className="flex min-h-[44px] items-center gap-sm rounded-[10px] px-sm text-label-md text-on-surface hover:bg-surface"
                  >
                    <span
                      className={cn(
                        'tabular grid size-6 shrink-0 place-items-center rounded-full text-label-sm',
                        done[x.n]
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-surface-container text-text-secondary',
                      )}
                      aria-hidden
                    >
                      {done[x.n] ? <Check size={14} strokeWidth={2.6} /> : x.n}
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

          <Stage n={1} done={done[1]}>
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
            <div className="grid gap-lg sm:grid-cols-2">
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
                      value={v.openings}
                      onChange={(e) => set('openings', Number(e.target.value.replace(/\D/g, '')) || 1)}
                    />
                  )}
                </Field>
              )}
              <Field label="Hiring manager" className="sm:col-span-2">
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
          </Stage>

          <Stage n={2} done={done[2]}>
            <fieldset id="rf-requiredSkills" className="space-y-sm">
              <legend className="mb-[7px] text-label-md text-on-surface">
                Required skills{' '}
                <span className="tabular font-normal text-text-secondary">({v.requiredSkills.length}/6)</span>
              </legend>
              {v.requiredSkills.length > 0 && (
                <ul className="divide-y divide-outline rounded-[12px] border border-outline">
                  {v.requiredSkills.map((s, i) => (
                    <li key={s.skillId} className="flex flex-wrap items-center gap-sm px-md py-sm">
                      <span className="min-w-0 flex-1 basis-[120px] text-label-lg text-on-surface">
                        {name(s.skillId)}
                      </span>
                      <div className="flex min-w-0 flex-1 basis-[200px] items-center gap-xs">
                        <Select
                          aria-label={`${name(s.skillId)} minimum level`}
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
                          className="grid size-12 shrink-0 place-items-center rounded-[10px] text-text-secondary hover:bg-surface-container hover:text-primary"
                          onClick={() =>
                            set(
                              'requiredSkills',
                              v.requiredSkills.filter((_, j) => j !== i),
                            )
                          }
                        >
                          <X size={18} strokeWidth={1.8} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {errors.requiredSkills && (
                <p className="flex items-start gap-xs text-label-sm text-danger">
                  <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-current" />
                  {errors.requiredSkills}
                </p>
              )}
              {v.requiredSkills.length < 6 && (
                <div className="flex gap-sm">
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
                    className="min-h-[48px]"
                    onClick={() => {
                      set('requiredSkills', [...v.requiredSkills, { skillId: addSkill, minLevel: 3 }])
                      setAddSkill('')
                    }}
                  >
                    Add
                  </Button>
                </div>
              )}
            </fieldset>
            <fieldset className="space-y-sm">
              <legend className="mb-[7px] text-label-md text-on-surface">
                Nice to have{' '}
                <span className="tabular font-normal text-text-secondary">({v.niceSkills.length}/4)</span>
              </legend>
              {v.niceSkills.length > 0 && (
                <div className="flex flex-wrap gap-sm">
                  {v.niceSkills.map((id) => (
                    <span
                      key={id}
                      className="inline-flex min-h-[40px] items-center gap-xs rounded-full bg-surface-container pl-md text-label-md text-on-surface"
                    >
                      {name(id)}
                      <button
                        type="button"
                        aria-label={`Remove ${name(id)}`}
                        className="grid size-10 place-items-center rounded-full hover:bg-outline"
                        onClick={() =>
                          set(
                            'niceSkills',
                            v.niceSkills.filter((x) => x !== id),
                          )
                        }
                      >
                        <X size={16} strokeWidth={1.8} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {v.niceSkills.length < 4 && (
                <div className="flex gap-sm">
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
                    className="min-h-[48px]"
                    onClick={() => {
                      set('niceSkills', [...v.niceSkills, addNice])
                      setAddNice('')
                    }}
                  >
                    Add
                  </Button>
                </div>
              )}
            </fieldset>
          </Stage>

          <Stage n={3} done={done[3]}>
            <fieldset>
              <legend className="mb-md text-label-lg text-primary">Compensation</legend>
              <div className="grid gap-lg sm:grid-cols-2">
                <Field label="Currency">
                  {(p) => (
                    <Select
                      {...p}
                      value={v.payCurrency}
                      onChange={(e) => {
                        setV({
                          ...v,
                          payCurrency: e.target.value,
                          payPeriod: e.target.value === 'INR' ? 'YEAR' : 'MONTH',
                        })
                        setDirty(true)
                      }}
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
                <Field
                  id="rf-payMax"
                  label="Pay to"
                  error={errors.payMax}
                  helper="At most twice the minimum."
                >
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
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-md text-label-lg text-primary">Location and work mode</legend>
              <div className="grid gap-lg sm:grid-cols-2">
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
            </fieldset>
          </Stage>

          <Stage n={4} done={done[4]}>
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
              <p className="flex items-center gap-sm text-body-sm text-text-secondary">
                <Lock size={18} strokeWidth={1.8} aria-hidden /> Async video questions are on Growth and Team.
              </p>
            )}
          </Stage>

          <div className="sticky bottom-0 z-10 -mx-lg flex flex-wrap items-center justify-end gap-sm border-t border-outline bg-surface px-lg py-md sm:mx-0 sm:px-0 [&>button]:flex-1 sm:[&>button]:flex-none [&>span]:flex-1 sm:[&>span]:flex-none">
            {live && (
              <p className="w-full text-label-sm text-text-secondary sm:mr-auto sm:w-auto">
                {changes.length
                  ? `${changes.length} ${changes.length === 1 ? 'change' : 'changes'} not saved`
                  : 'No changes yet'}
              </p>
            )}
            <Button type="button" variant="secondary" size="lg" loading={busy === 'draft'} onClick={draft}>
              Save draft
            </Button>
            <Button
              type="button"
              size="lg"
              loading={busy === 'publish'}
              disabledReason={publishBlock}
              onClick={live ? () => valid() && setReview(true) : publish}
            >
              {live ? 'Save and keep open' : 'Publish role'}
            </Button>
          </div>
        </form>

        <aside
          className={cn(
            'flex min-w-0 flex-col gap-lg lg:sticky lg:top-6 lg:self-start',
            tab === 'form' && 'hidden lg:flex',
          )}
          aria-label="Preview and checks"
        >
          {live && (
            <div className="rounded-xl border border-outline bg-surface-card p-5" data-testid="change-impact">
              <h2 className="font-heading text-h3 text-primary">Impact of your changes</h2>
              {changes.length ? (
                <>
                  <ul className="mt-sm flex flex-wrap gap-xs">
                    {shownChanges.map((k) => (
                      <li key={k}>
                        <span className="inline-flex rounded-full bg-surface-container px-[10px] py-[4px] text-label-sm text-on-surface">
                          {k.startsWith('pay') ? 'Pay band' : FIELD_LABEL[k]}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-md list-disc space-y-xs pl-5 text-body-sm text-on-surface">
                    {impacts.length ? (
                      impacts.map((t) => <li key={t}>{t}</li>)
                    ) : (
                      <li>Internal details only. Candidates see no difference.</li>
                    )}
                  </ul>
                </>
              ) : (
                <p className="mt-xs text-body-sm text-text-secondary">
                  This role is live. Edit a field to see what it changes for candidates and your deck.
                </p>
              )}
            </div>
          )}
          {publishChecks && !live && (
            <div
              className="rounded-xl border border-outline bg-surface-card p-5"
              data-testid="publish-checklist"
            >
              <h2 className="font-heading text-h3 text-primary">Before you publish</h2>
              <ul className="mt-md flex flex-col gap-sm">
                <CheckItem ok={publishChecks.verified}>
                  {publishChecks.verified ? 'Company verified' : 'Verify your company to publish roles.'}
                </CheckItem>
                <CheckItem ok={publishChecks.canPublish}>
                  {publishChecks.canPublish
                    ? 'You can publish roles'
                    : 'Ask the company owner for a seat to publish roles.'}
                </CheckItem>
                <CheckItem ok={limitOk}>
                  Open roles:{' '}
                  <span className="tabular">
                    {publishChecks.open} of {publishChecks.limit === -1 ? 'unlimited' : publishChecks.limit}
                  </span>{' '}
                  on {publishChecks.planName}
                </CheckItem>
                {SECTIONS.map((x) => (
                  <CheckItem key={x.n} ok={done[x.n]}>
                    {x.label} {done[x.n] ? 'complete' : 'needs filling in'}
                  </CheckItem>
                ))}
              </ul>
              {(!publishChecks.verified || !limitOk) && (
                <div className="mt-md flex flex-wrap gap-sm border-t border-outline pt-md">
                  {!publishChecks.verified && (
                    <LinkButton href="/r/company/verify" size="sm" variant="secondary">
                      Verify company
                    </LinkButton>
                  )}
                  {!limitOk && (
                    <LinkButton href="/r/billing?change=1" size="sm" variant="secondary">
                      Change plan
                    </LinkButton>
                  )}
                </div>
              )}
            </div>
          )}
          <section aria-label="Live candidate card preview">
            <p className="mb-sm text-label-md text-text-secondary">Live candidate card preview</p>
            <RoleCard role={preview} />
          </section>
        </aside>
      </div>

      <Sheet
        open={review}
        onOpenChange={setReview}
        wide
        title="Review changes before saving"
        description="This role is live. Saving updates candidate decks straight away."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReview(false)}>
              Keep editing
            </Button>
            <Button loading={busy === 'publish'} disabled={!changes.length} onClick={publish}>
              Save changes
            </Button>
          </>
        }
      >
        {changes.length ? (
          <div className="flex flex-col gap-lg">
            <dl className="divide-y divide-outline rounded-[12px] border border-outline">
              {shownChanges.map((k) => (
                <div key={k} className="grid gap-xs px-md py-sm sm:grid-cols-[150px_1fr]">
                  <dt className="text-label-sm text-text-secondary">
                    {k.startsWith('pay') ? 'Pay band' : FIELD_LABEL[k]}
                  </dt>
                  <dd className="min-w-0 break-words text-body-sm text-on-surface">
                    <span className="text-text-secondary line-through">{show(k, initial)}</span>
                    <span aria-hidden> → </span>
                    <span className="sr-only"> changes to </span>
                    <span className="font-semibold">{show(k, v)}</span>
                  </dd>
                </div>
              ))}
            </dl>
            {impacts.length > 0 && (
              <ul className="list-disc space-y-xs pl-5 text-body-sm text-on-surface">
                {impacts.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <p className="text-body-md text-on-surface">You haven’t changed anything yet.</p>
        )}
      </Sheet>
    </div>
  )
}
