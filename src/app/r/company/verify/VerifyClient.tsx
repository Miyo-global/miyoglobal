'use client'

import { useEffect, useRef, useState } from 'react'
import { CircleCheck, CircleX, CircleHelp, FileText, Upload } from '@/components/icons'
import { Button, LinkButton, Spinner } from '@/components/ui/Button'
import { StatusChip, TrustBadge, type Tone } from '@/components/ui/Chips'
import { Field, Input, Select, Textarea, ErrorSummary } from '@/components/ui/Field'
import { Banner, Card, PageHeader } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import {
  CHECK_LABEL,
  formatError,
  flagSentence,
  panWarning,
  type FieldKey,
  type FieldSpec,
} from '@/lib/verification-rules'

type Check = { kind: string; result: string; points: number; detail: Record<string, unknown> }
type Existing = {
  id: string
  status: string
  score: number
  tier: string
  flags: string[]
  infoRequest: string | null
  adminNote: string | null
  inputs: Record<string, string>
  checks: Check[]
  documents: string[]
}

const NEEDS: Record<string, string[]> = {
  PRIVATE_LTD: ['GSTIN', 'CIN from the MCA register', 'PAN (optional)', 'LinkedIn company page (optional)'],
  PUBLIC_LTD: ['GSTIN', 'CIN from the MCA register', 'PAN (optional)', 'LinkedIn company page (optional)'],
  LLP: ['GSTIN', 'LLPIN', 'PAN (optional)', 'LinkedIn company page (optional)'],
  STARTUP_DPIIT: ['DPIIT recognition number', 'GSTIN or CIN', 'PAN, Udyam, LinkedIn (optional)'],
  MSME: ['GSTIN', 'Udyam number', 'PAN, CIN, LinkedIn (optional)'],
  MNC_SUBSIDIARY: ['GSTIN', 'CIN', 'Parent company name', 'Parent D-U-N-S (optional)'],
  UAE_MAINLAND: ['Trade licence number and issuing authority', 'D-U-N-S, LinkedIn, TRN (optional)'],
  UAE_FREE_ZONE: ['Free-zone licence number and authority', 'D-U-N-S, LinkedIn (optional)'],
  FOREIGN: ['Registry number and country', 'D-U-N-S, LinkedIn (optional)'],
}

function resultText(c: Check) {
  if (c.kind === 'EMAIL_DOMAIN')
    return c.result === 'PASS' ? 'Matches your company domain' : 'Not a company email'
  if (c.kind === 'DNS')
    return c.result === 'PASS'
      ? `Found · ${c.detail.registered}`
      : c.result === 'FAIL'
        ? `Too new · ${c.detail.registered}`
        : 'Not found'
  if (c.result === 'NOT_FOUND') return 'Not found'
  if (c.result === 'SKIPPED') return 'Skipped'
  if (c.result === 'ERROR') return 'No response'
  if (c.kind === 'GSTIN' && c.result === 'FAIL')
    return c.detail.nameMatches === false && c.detail.status === 'ACTIVE'
      ? "Name doesn't match"
      : `Found · ${String(c.detail.status).toLowerCase()}`
  if (c.kind === 'MCA' && c.result === 'FAIL')
    return `Found · ${String(c.detail.status).toLowerCase().replace('_', ' ')}`
  if (c.kind === 'PAN' && c.result === 'FAIL') return "Doesn't match the GSTIN"
  if (c.kind === 'TRADE_LICENCE' && c.result === 'FAIL') return 'Found · expired'
  if (c.result === 'FAIL') return "Found · doesn't match"
  return 'Found · Active'
}

/** Each verification state, in plain words, with what happens next. */
const STATE: Record<string, { label: string; tone: Tone; text: string }> = {
  NONE: {
    label: 'Not verified yet',
    tone: 'neutral',
    text: 'Enter your registration numbers. We check them against public registries in about a minute.',
  },
  AUTO_PASSED: {
    label: 'Approved',
    tone: 'success',
    text: 'You can publish roles and request matches. Update your details if your registration changes.',
  },
  APPROVED: {
    label: 'Approved by the MIYO desk',
    tone: 'success',
    text: 'You can publish roles and request matches. Update your details if your registration changes.',
  },
  MANUAL_REVIEW: {
    label: 'With a reviewer',
    tone: 'warning',
    text: 'Someone on the MIYO desk looks at your case, usually within one working day. A registration document helps them decide.',
  },
  INFO_REQUESTED: {
    label: 'Information requested',
    tone: 'warning',
    text: 'Read the note from the desk, upload a document or correct your details, then run the checks again.',
  },
  REJECTED: {
    label: 'Not approved',
    tone: 'danger',
    text: 'Read the reviewer’s note. You can’t publish roles or request matches with this registration.',
  },
}

function Icon({ r }: { r: string }) {
  if (r === 'PASS')
    return <CircleCheck size={20} strokeWidth={1.5} className="text-success" aria-label="Passed" />
  if (r === 'FAIL' || r === 'ERROR')
    return <CircleX size={20} strokeWidth={1.5} className="text-danger" aria-label="Failed" />
  return <CircleHelp size={20} strokeWidth={1.5} className="text-text-secondary" aria-label="Not found" />
}

export function VerifyClient({
  company,
  fields,
  canSubmit,
  startAt,
  existing,
}: {
  company: {
    name: string
    legalName: string
    country: string
    entityType: string
    status: string
    tier: string
  }
  fields: FieldSpec[]
  canSubmit: boolean
  startAt: 'A' | 'C'
  existing: Existing | null
}) {
  const [step, setStep] = useState<'A' | 'B' | 'C'>(startAt)
  const [vals, setVals] = useState<Record<string, string>>(existing?.inputs ?? {})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [running, setRunning] = useState(false)
  const [kase, setKase] = useState<Existing | null>(existing)
  const [revealed, setRevealed] = useState(existing?.checks.length ?? 0)
  const [file, setFile] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const toast = useToast()
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current)
    },
    [],
  )

  const plannedKinds = [
    'EMAIL_DOMAIN',
    'DNS',
    ...fields
      .filter((f) => vals[f.key])
      .map(
        (f) =>
          (
            ({
              gstin: 'GSTIN',
              cin: 'MCA',
              llpin: 'MCA',
              pan: 'PAN',
              dpiitNumber: 'DPIIT',
              udyamNumber: 'UDYAM',
              linkedinUrl: 'LINKEDIN',
              tradeLicenceNumber: 'TRADE_LICENCE',
              duns: 'DUNS',
              parentDuns: 'MNC_PARENT',
              registryNumber: 'REGISTRY',
            }) as Record<string, string>
          )[f.key],
      )
      .filter(Boolean),
  ]

  const validate = () => {
    const e: Record<string, string> = {}
    for (const f of fields) {
      const v = (vals[f.key] ?? '').trim()
      if (!v) {
        if (f.required) e[f.key] = `Enter the ${f.label}.`
        continue
      }
      const err = formatError(f.key, v)
      if (err) e[f.key] = err
    }
    if (company.entityType === 'STARTUP_DPIIT' && !vals.gstin && !vals.cin)
      e.gstin = 'Enter a GSTIN or a CIN.'
    setErrors(e)
    return !Object.keys(e).length
  }

  const reveal = (n: number) => {
    setRevealed(0)
    let i = 0
    timer.current = setInterval(() => {
      i += 1
      setRevealed(i)
      if (i >= n && timer.current) clearInterval(timer.current)
    }, 450)
  }

  const run = async () => {
    if (!validate()) return
    setServerError(null)
    setRunning(true)
    setStep('C')
    setRevealed(0)
    const r =
      kase?.status === 'INFO_REQUESTED'
        ? await api<{ case: Existing & { redFlags: string[] } }>(
            `/api/company/verification/${kase.id}/respond`,
            { json: { inputs: vals, message } },
          )
        : await api<{ case: Existing & { redFlags: string[]; tierComputed: string } }>(
            '/api/company/verification',
            { json: { inputs: vals } },
          )
    setRunning(false)
    if (r.error) {
      setStep('B')
      if (r.error.fields) setErrors(r.error.fields as Record<string, string>)
      setServerError(r.error.message)
      return
    }
    const c = r.data!.case as unknown as {
      id: string
      status: string
      score: number
      tierComputed: string
      redFlags: string[]
      infoRequest: string | null
      adminNote: string | null
      inputs: Record<string, string>
      checks: Check[]
      documents: { name: string }[]
    }
    setKase({
      id: c.id,
      status: c.status,
      score: c.score,
      tier: c.tierComputed,
      flags: c.redFlags,
      infoRequest: c.infoRequest,
      adminNote: c.adminNote,
      inputs: c.inputs,
      checks: c.checks,
      documents: (c.documents ?? []).map((d) => d.name),
    })
    reveal(c.checks.length)
  }

  const upload = async () => {
    if (!file || !kase) return
    setBusy(true)
    const f = new FormData()
    f.append('file', file)
    const r = await api(`/api/company/verification/${kase.id}/documents`, { method: 'POST', body: f })
    setBusy(false)
    if (r.error) {
      setUploadError(r.error.message)
      return toast.show(r.error.message, { tone: 'error' })
    }
    setUploadError(null)
    setKase({ ...kase, documents: [...kase.documents, file.name] })
    setFile(null)
    toast.show('Document uploaded.')
  }

  const doneRevealing = kase && revealed >= kase.checks.length
  const running0 = running || (kase && !doneRevealing)
  const shownScore = kase ? kase.checks.slice(0, revealed).reduce((s, c) => s + c.points, 0) : 0

  return (
    <div className="flex max-w-3xl flex-col gap-lg">
      <PageHeader title="Verify your company" kicker={company.name}>
        Required before publishing roles and requesting candidate matches.
      </PageHeader>
      {(() => {
        const st = STATE[running ? '' : (kase?.status ?? 'NONE')]
        if (!st) return null
        return (
          <section
            aria-label="Verification status"
            className="flex flex-wrap items-start gap-x-lg gap-y-sm rounded-xl border border-outline bg-surface-card px-5 py-lg"
          >
            <StatusChip tone={st.tone}>{st.label}</StatusChip>
            <p className="min-w-0 flex-1 basis-[260px] text-body-sm text-on-surface">{st.text}</p>
          </section>
        )
      })()}
      <ol
        className="grid grid-cols-3 gap-xs rounded-xl border border-outline bg-surface-card p-xs"
        aria-label="Verification steps"
      >
        {(
          [
            ['A', 1, "What you'll need"],
            ['B', 2, 'Registration details'],
            ['C', 3, 'Checks & results'],
          ] as const
        ).map(([k, n, l]) => (
          <li
            key={k}
            aria-current={step === k ? 'step' : undefined}
            className={
              step === k
                ? 'flex min-h-[44px] items-center gap-sm rounded-[10px] bg-primary px-sm text-label-md text-on-primary sm:px-md'
                : 'flex min-h-[44px] items-center gap-sm rounded-[10px] px-sm text-label-md text-text-secondary sm:px-md'
            }
          >
            <span
              aria-hidden
              className={
                step === k
                  ? 'tabular grid size-6 shrink-0 place-items-center rounded-full bg-brand-gold text-label-sm text-on-brand-gold'
                  : 'tabular grid size-6 shrink-0 place-items-center rounded-full bg-surface-container text-label-sm'
              }
            >
              {n}
            </span>
            <span className="sr-only">{n}. </span>
            <span className="hidden sm:inline">{l}</span>
            <span className="sr-only sm:hidden">{l}</span>
          </li>
        ))}
      </ol>
      {!canSubmit && (
        <Banner tone="info">
          Only the company owner or an admin can submit verification. You can see the status here.
        </Banner>
      )}

      {step === 'A' && (
        <Card>
          <h2 className="font-heading text-h3 text-primary">What you&apos;ll need</h2>
          <p className="mt-xs text-body-md text-on-surface">
            About 5 minutes. We check these against public registries. Nothing is shown to candidates except
            your tier badge.
          </p>
          <ul className="mt-lg divide-y divide-outline border-y border-outline">
            {(NEEDS[company.entityType] ?? NEEDS.FOREIGN).map((n) => (
              <li key={n} className="flex items-center gap-sm py-sm text-body-md text-on-surface">
                <CircleCheck size={18} aria-hidden className="shrink-0 text-text-secondary" />
                {n}
              </li>
            ))}
          </ul>
          <div className="mt-xl">
            <Button variant="primary" size="lg" onClick={() => setStep('B')} disabled={!canSubmit}>
              Enter registration details
            </Button>
          </div>
        </Card>
      )}

      {step === 'B' && (
        <Card>
          <h2 className="font-heading text-h3 text-primary">Registration details</h2>
          <p className="mt-xs text-body-sm text-text-secondary">
            Legal name on file: <span className="font-semibold text-on-surface">{company.legalName}</span>
          </p>
          {kase?.status === 'INFO_REQUESTED' && kase.infoRequest && (
            <Banner tone="warning" className="mt-4" title="The MIYO desk asked">
              &ldquo;{kase.infoRequest}&rdquo;
            </Banner>
          )}
          {serverError && (
            <Banner tone="danger" className="mt-4">
              {serverError}
            </Banner>
          )}
          <div className="mt-4">
            <ErrorSummary
              errors={Object.entries(errors).map(([field, message]) => ({ field: `f-${field}`, message }))}
            />
          </div>
          <form
            noValidate
            className="mt-lg grid gap-lg sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              void run()
            }}
          >
            {fields.map((f) => (
              <Field
                key={f.key}
                id={`f-${f.key}`}
                label={`${f.label}${f.required ? '' : ' (optional)'}`}
                helper={f.key === 'pan' && vals.pan ? (panWarning(vals.pan) ?? f.hint) : f.hint}
                error={errors[f.key]}
                className={f.key === 'parentCompanyName' || f.key === 'linkedinUrl' ? 'sm:col-span-2' : ''}
              >
                {(p) =>
                  f.options ? (
                    <Select
                      {...p}
                      value={vals[f.key] ?? ''}
                      onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })}
                    >
                      <option value="">Pick one</option>
                      {f.options.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      {...p}
                      name={f.key}
                      mono={f.mono}
                      value={vals[f.key as FieldKey] ?? ''}
                      onChange={(e) =>
                        setVals({ ...vals, [f.key]: f.mono ? e.target.value.toUpperCase() : e.target.value })
                      }
                      autoComplete="off"
                    />
                  )
                }
              </Field>
            ))}
            {kase?.status === 'INFO_REQUESTED' && (
              <Field label="Message to the MIYO desk (optional)" className="sm:col-span-2">
                {(p) => (
                  <Textarea {...p} value={message} onChange={(e) => setMessage(e.target.value)} rows={2} />
                )}
              </Field>
            )}
            <div className="flex flex-wrap gap-sm border-t border-outline pt-lg sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setStep(kase ? 'C' : 'A')}>
                Back
              </Button>
              <Button type="submit" variant="accent" disabled={!canSubmit}>
                Run checks
              </Button>
            </div>
          </form>
        </Card>
      )}

      {step === 'C' && (
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-sm">
            <h2 className="font-heading text-h3 text-primary">Checks</h2>
            <p className="tabular text-label-lg text-primary" aria-live="polite">
              Score {running ? 0 : shownScore} of 100
            </p>
          </div>
          <ul className="mt-md divide-y divide-outline border-y border-outline" aria-busy={!!running0}>
            {(running
              ? plannedKinds.map((k) => ({ kind: k, result: 'PENDING', points: 0, detail: {} }))
              : (kase?.checks ?? [])
            ).map((c, i) => {
              const pending = running || i >= revealed
              return (
                <li
                  key={c.kind + i}
                  className="flex flex-wrap items-center gap-x-md gap-y-xs py-md"
                  data-testid={`check-${c.kind}`}
                >
                  {pending ? <Spinner className="h-5 w-5 text-text-secondary" /> : <Icon r={c.result} />}
                  <span className="min-w-0 flex-1 basis-[160px] text-label-lg text-on-surface">
                    {CHECK_LABEL[c.kind] ?? (c.kind === 'REGISTRY' ? 'Company registry' : c.kind)}
                  </span>
                  <span className="text-body-sm text-text-secondary">
                    {pending ? 'Checking…' : resultText(c)}
                  </span>
                  <span className="tabular w-12 text-right text-label-md text-on-surface">
                    {pending ? '' : `+${c.points}`}
                  </span>
                </li>
              )
            })}
          </ul>
          {kase && doneRevealing && !running && (
            <div className="mt-xl flex flex-col gap-lg">
              {(kase.status === 'AUTO_PASSED' || kase.status === 'APPROVED') && (
                <Banner
                  tone="success"
                  title={`Verified. Your ${kase.tier === 'TRUSTED' ? 'Trusted' : kase.tier === 'BASIC' ? 'Basic' : 'Verified'} badge is live on every role.`}
                >
                  <span className="inline-flex items-center gap-2">
                    Tier <TrustBadge tier={kase.tier} />
                  </span>
                </Banner>
              )}
              {kase.status === 'MANUAL_REVIEW' && (
                <Banner tone="warning" title="A MIYO reviewer is checking your registration">
                  {kase.flags.includes('ALL_NOT_FOUND')
                    ? "We couldn't find any of these numbers. Check them, or upload your GST certificate for a manual review."
                    : `${kase.flags.map(flagSentence).join(' ') || 'Your score is below the automatic approval level.'} Expect an answer within one working day.`}{' '}
                  You can draft roles and preview your deck while you wait.
                </Banner>
              )}
              {kase.status === 'INFO_REQUESTED' && (
                <Banner
                  tone="warning"
                  title="The MIYO desk needs more information"
                  action={
                    <Button size="sm" variant="primary" onClick={() => setStep('B')}>
                      Update details
                    </Button>
                  }
                >
                  &ldquo;{kase.infoRequest}&rdquo;
                </Banner>
              )}
              {kase.status === 'REJECTED' && (
                <Banner tone="danger" title="Verification not approved">
                  {kase.adminNote ? <>&ldquo;{kase.adminNote}&rdquo; </> : null}Write to beta@miyoglobal.com
                  if you think this is wrong.
                </Banner>
              )}
              {['MANUAL_REVIEW', 'INFO_REQUESTED'].includes(kase.status) && canSubmit && (
                <div className="rounded-[14px] border border-outline p-lg">
                  <p className="text-label-lg text-primary">Upload a document</p>
                  <p className="text-body-sm text-text-secondary">
                    GST certificate, trade licence or incorporation certificate. PDF, JPG or PNG up to 5 MB.
                  </p>
                  <div className="mt-md flex flex-col gap-sm sm:flex-row sm:items-center">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      aria-label="Document"
                      data-testid="verification-document"
                      onChange={(e) => {
                        setFile(e.target.files?.[0] ?? null)
                        setUploadError(null)
                      }}
                      className="min-w-0 text-body-sm file:mr-md file:min-h-[44px] file:cursor-pointer file:rounded-[10px] file:border file:border-outline-strong file:bg-surface-card file:px-md file:text-label-md file:text-primary"
                    />
                    <Button variant="secondary" size="sm" disabled={!file} loading={busy} onClick={upload}>
                      <Upload size={16} strokeWidth={1.5} /> Upload
                    </Button>
                  </div>
                  {file && (
                    <p
                      className="mt-sm flex items-center gap-sm text-label-sm text-text-secondary"
                      aria-live="polite"
                    >
                      {busy ? <Spinner className="h-4 w-4" /> : <FileText size={16} aria-hidden />}
                      {busy ? 'Uploading ' : 'Ready to upload: '}
                      {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
                    </p>
                  )}
                  {uploadError && <p className="mt-sm text-label-sm text-danger">{uploadError}</p>}
                  {kase.documents.length > 0 && (
                    <ul
                      className="mt-md divide-y divide-outline border-t border-outline"
                      aria-label="Uploaded documents"
                    >
                      {kase.documents.map((d, i) => (
                        <li key={d + i} className="flex flex-wrap items-center gap-sm py-sm">
                          <FileText size={16} aria-hidden className="text-text-secondary" />
                          <span className="min-w-0 flex-1 break-all text-body-sm text-on-surface">
                            <span className="sr-only">Uploaded: </span>
                            {d}
                          </span>
                          <StatusChip tone="info">Received · waiting for review</StatusChip>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div className="flex flex-wrap gap-sm border-t border-outline pt-lg">
                <LinkButton href="/r/home" variant="primary">
                  Go to home
                </LinkButton>
                <LinkButton href="/r/roles/new" variant="secondary">
                  Post a role
                </LinkButton>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
