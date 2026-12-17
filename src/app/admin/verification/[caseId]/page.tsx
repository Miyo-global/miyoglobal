import { pageUser } from '@/server/auth/session'
import { notFound } from 'next/navigation'
import { db, people, json } from '@/server/db'
import { storage } from '@/server/adapters/storage'
import Link from 'next/link'
import { Banner } from '@/components/ui/Misc'
import { buttonClass } from '@/components/ui/Button'
import { ArrowLeft, FileText } from '@/components/icons'
import { StatusChip, TrustBadge, type Tone } from '@/components/ui/Chips'
import { CHECK_LABEL, ENTITY_LABEL, FLAG_LABEL, normaliseName } from '@/lib/verification-rules'
import { formatDateTime } from '@/lib/dates'
import { DecidePanel } from './DecidePanel'
import { currentWorkspace } from '@/server/workspace'

export const metadata = { title: 'Verification case' }

const STATE: Record<string, [string, Tone]> = {
  PENDING: ['Not started', 'neutral'],
  MANUAL_REVIEW: ['Needs review', 'warning'],
  INFO_REQUESTED: ['Waiting for the company', 'info'],
  AUTO_PASSED: ['Approved', 'success'],
  APPROVED: ['Approved', 'success'],
  REJECTED: ['Rejected', 'danger'],
}

function Diff({ a, b }: { a: string; b: string }) {
  const tb = new Set(normaliseName(b).split(' '))
  return (
    <span>
      {normaliseName(a)
        .split(' ')
        .map((w, i) => (
          <span
            key={i}
            className={tb.has(w) ? '' : 'rounded-sm bg-warning-container px-0.5 text-on-warning-container'}
          >
            {w}{' '}
          </span>
        ))}
    </span>
  )
}

export default async function CasePage({ params }: { params: Promise<{ caseId: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const { caseId } = await params
  const vc = await db.verificationCase.findUnique({
    where: { id: caseId },
    include: {
      company: { include: { members: { where: { user: await people() }, include: { user: true } } } },
      checks: true,
    },
  })
  if (!vc) notFound()
  const inputs = json<Record<string, string>>(vc.inputs, {})
  const gst = vc.checks.find((c) => c.kind === 'GSTIN')
  const registryName = String(
    json<Record<string, unknown>>(gst?.detail, {}).legalName ??
      json<Record<string, unknown>>(vc.checks.find((c) => c.kind === 'MCA')?.detail, {}).name ??
      json<Record<string, unknown>>(vc.checks.find((c) => c.kind === 'TRADE_LICENCE')?.detail, {}).name ??
      '',
  )
  const reports = await db.report.findMany({ where: { targetType: 'COMPANY', targetId: vc.companyId } })
  const history = await db.auditLog.findMany({
    where: { OR: [{ targetId: caseId }, { targetId: vc.companyId }] },
    include: { actor: true },
    orderBy: { createdAt: 'desc' },
  })
  const flags = json<string[]>(vc.redFlags, [])
  const docs = json<{ key: string; name: string; at: string }[]>(vc.documents, [])
  const live = (await currentWorkspace()) === 'LIVE'
  const [stateLabel, stateTone] = STATE[vc.status] ?? [vc.status.toLowerCase(), 'neutral']
  const panel = 'min-w-0 rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]'
  return (
    <div className="flex min-w-0 flex-col gap-xl">
      <Link
        href="/admin/verification"
        className="inline-flex min-h-[44px] items-center gap-xs self-start text-label-md text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Back to verification queue
      </Link>
      <header className="-mt-md flex flex-wrap items-start justify-between gap-md">
        <div className="min-w-0">
          <h1 className="break-words font-heading text-h1 text-primary">{vc.company.displayName}</h1>
          <p className="mt-xs text-body-md text-text-secondary">
            {vc.company.country === 'AE' ? 'UAE' : 'India'} ·{' '}
            {ENTITY_LABEL[vc.company.entityType] ?? vc.company.entityType} · Submitted{' '}
            {formatDateTime(vc.submittedAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-sm">
          <StatusChip tone={stateTone}>{stateLabel}</StatusChip>
          {vc.tierFinal && <TrustBadge tier={vc.tierFinal} />}
          {!live && (
            <span className="tabular rounded-full bg-surface-container px-[10px] py-[4px] text-label-sm font-semibold text-on-surface">
              Sample score {vc.score} / 100
            </span>
          )}
        </div>
      </header>
      {flags.length > 0 && (
        <Banner
          tone="warning"
          title={`Discrepancy flagged: ${flags.map((f) => FLAG_LABEL[f] ?? f).join(', ')}`}
        >
          Compare the entered details with the registry before approving, or request a document.
        </Banner>
      )}
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={panel} aria-labelledby="docs">
            <h2 id="docs" className="font-heading text-title-lg text-primary">
              Registration documents
            </h2>
            {docs.length ? (
              <ul className="mt-md divide-y divide-outline">
                {docs.map((d) => (
                  <li key={d.key} className="flex flex-wrap items-center justify-between gap-md py-sm">
                    <span className="flex min-w-0 items-center gap-sm">
                      <FileText
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden
                        className="shrink-0 text-text-secondary"
                      />
                      <span className="min-w-0 break-all text-label-md text-on-surface">{d.name}</span>
                    </span>
                    <a
                      href={storage.getSignedUrl(d.key)}
                      target="_blank"
                      rel="noreferrer"
                      className={buttonClass('secondary', 'sm')}
                    >
                      Inspect
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-sm text-body-md text-text-secondary">No documents uploaded.</p>
            )}
            {vc.ownerResponse && (
              <blockquote className="mt-md rounded-lg bg-surface px-md py-sm text-body-md text-on-surface">
                Owner wrote: &ldquo;{vc.ownerResponse}&rdquo;
              </blockquote>
            )}
            {vc.infoRequest && (
              <p className="mt-sm text-body-sm text-text-secondary">
                Desk asked: &ldquo;{vc.infoRequest}&rdquo;
              </p>
            )}
          </section>
          <section className={panel} aria-labelledby="entered">
            <h2 id="entered" className="font-heading text-title-lg text-primary">
              Entered vs registry
            </h2>
            <dl className="mt-md grid grid-cols-1 gap-x-xl gap-y-md sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-label-sm text-text-secondary">Legal name entered</dt>
                <dd className="break-words text-body-md text-on-surface">
                  {registryName ? (
                    <Diff a={vc.company.legalName} b={registryName} />
                  ) : (
                    normaliseName(vc.company.legalName)
                  )}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-label-sm text-text-secondary">Legal name on registry</dt>
                <dd className="break-words text-body-md text-on-surface">
                  {registryName ? <Diff a={registryName} b={vc.company.legalName} /> : 'Not found'}
                </dd>
              </div>
              {Object.entries(inputs).map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="text-label-sm text-text-secondary">{k}</dt>
                  <dd className="break-words text-body-md text-on-surface">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className={panel} aria-labelledby="checks">
            <h2 id="checks" className="font-heading text-title-lg text-primary">
              {live ? 'Registry lookups recorded' : 'Sample registry checks'}
            </h2>
            <p className="mt-xs text-body-sm text-text-secondary">
              {live
                ? 'Verified companies are reviewed by a person. Nothing here was approved automatically; check each source yourself.'
                : 'Simulated lookups on sample data. They show how the score is built, not a real registry result.'}
            </p>
            {vc.checks.length ? (
              <ul className="mt-md divide-y divide-outline">
                {vc.checks.map((c) => (
                  <li key={c.id} className="flex min-w-0 items-start justify-between gap-md py-md">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-sm text-label-lg font-semibold text-on-surface">
                        {CHECK_LABEL[c.kind] ?? c.kind}
                        <StatusChip
                          tone={c.result === 'PASS' ? 'success' : c.result === 'FAIL' ? 'danger' : 'neutral'}
                        >
                          {c.result.toLowerCase().replace('_', ' ')}
                        </StatusChip>
                      </p>
                      <p className="mt-xs break-words text-body-sm text-text-secondary">
                        {Object.entries(json<Record<string, unknown>>(c.detail, {}))
                          .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
                          .join(' · ') || 'No detail'}
                      </p>
                    </div>
                    {!live && (
                      <span className="tabular shrink-0 rounded-full bg-surface-container px-[10px] py-[3px] text-label-sm text-text-secondary">
                        +{c.points}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-sm text-body-md text-text-secondary">No lookups recorded yet.</p>
            )}
          </section>
          <section className={panel} aria-labelledby="history">
            <h2 id="history" className="font-heading text-title-lg text-primary">
              History
            </h2>
            <ul className="mt-sm divide-y divide-outline text-body-sm">
              {history.map((h) => (
                <li key={h.id} className="flex flex-wrap justify-between gap-x-md py-sm">
                  <span className="min-w-0 break-words text-on-surface">
                    {h.action} · {h.actor.fullName}
                  </span>
                  <span className="tabular text-text-secondary">{formatDateTime(h.createdAt)}</span>
                </li>
              ))}
              {!history.length && <li className="py-sm text-text-secondary">No actions yet.</li>}
            </ul>
          </section>
        </div>
        <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-md">
          <DecidePanel
            caseId={vc.id}
            companyId={vc.companyId}
            computed={vc.tierComputed}
            status={vc.status}
            live={live}
          />
          <section className={panel} aria-labelledby="members">
            <h2 id="members" className="font-heading text-title-lg text-primary">
              Members
            </h2>
            <ul className="mt-sm divide-y divide-outline text-body-sm">
              {vc.company.members.map((m) => (
                <li key={m.id} className="min-w-0 py-sm">
                  <span className="block font-semibold text-on-surface">
                    {m.user.fullName} · {m.title}
                  </span>
                  <span className="block break-all text-text-secondary">{m.user.email}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className={panel} aria-labelledby="reports">
            <h2 id="reports" className="font-heading text-title-lg text-primary">
              Reports
            </h2>
            {reports.length ? (
              <ul className="mt-sm divide-y divide-outline text-body-sm">
                {reports.map((r) => (
                  <li key={r.id} className="break-words py-sm">
                    {r.reason.toLowerCase()} · {r.status.toLowerCase()}
                    {r.details ? <> · &ldquo;{r.details}&rdquo;</> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-sm text-body-md text-text-secondary">No reports against this company.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
