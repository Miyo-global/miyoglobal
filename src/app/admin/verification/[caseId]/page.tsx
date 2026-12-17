import { pageUser } from '@/server/auth/session'
import { notFound } from 'next/navigation'
import { db, people, json } from '@/server/db'
import { storage } from '@/server/adapters/storage'
import Link from 'next/link'
import { Card } from '@/components/ui/Misc'
import { ArrowLeft, TriangleAlert } from '@/components/icons'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { CHECK_LABEL, ENTITY_LABEL, FLAG_LABEL, normaliseName } from '@/lib/verification-rules'
import { formatDateTime } from '@/lib/dates'
import { DecidePanel } from './DecidePanel'
import { currentWorkspace } from '@/server/workspace'

export const metadata = { title: 'Verification case' }

function Diff({ a, b }: { a: string; b: string }) {
  const tb = new Set(normaliseName(b).split(' '))
  return (
    <span>
      {normaliseName(a)
        .split(' ')
        .map((w, i) => (
          <span key={i} className={tb.has(w) ? '' : 'bg-warning-container px-0.5 text-warning'}>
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
  return (
    <div className="flex flex-col gap-xl">
      <Link
        href="/admin/verification"
        className="inline-flex items-center gap-xs text-label-md text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Back to verification queue
      </Link>
      <header className="flex flex-col justify-between gap-lg md:flex-row md:items-start">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">{vc.company.displayName}</h1>
          <p className="mt-xs text-body-sm text-text-secondary">
            {vc.company.country === 'AE' ? 'UAE' : 'India'} corporate verification ·{' '}
            {ENTITY_LABEL[vc.company.entityType]} · Submitted {formatDateTime(vc.submittedAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-sm">
          <StatusChip
            tone={vc.status === 'MANUAL_REVIEW' ? 'warning' : vc.status === 'REJECTED' ? 'danger' : 'success'}
          >
            {vc.status.replace('_', ' ').toLowerCase()}
          </StatusChip>
          <TrustBadge tier={vc.tierComputed} />
          <span className="rounded-sm border border-brand-gold bg-gold-container px-md py-xs font-mono text-mono-md font-semibold text-on-gold-container">
            Trust score: {vc.score} / 100
          </span>
        </div>
      </header>
      <div className="grid gap-xl lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-xl">
          {flags.length > 0 && (
            <div className="flex gap-md rounded-md border border-warning bg-warning-container p-lg text-on-warning-container">
              <TriangleAlert size={20} strokeWidth={1.75} className="shrink-0" aria-hidden />
              <div>
                <p className="text-label-lg font-semibold">
                  Discrepancy flagged: {flags.map((f) => FLAG_LABEL[f] ?? f).join(', ')}
                </p>
                <p className="mt-xs text-body-sm">
                  Compare the entered details with the registry before approving, or request a document.
                </p>
              </div>
            </div>
          )}
          <Card>
            <h2 className="font-headline text-title-lg text-primary">Entered vs registry</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-body-sm text-text-secondary">Legal name entered</dt>
                <dd className="font-mono text-body-sm text-on-surface">
                  {registryName ? (
                    <Diff a={vc.company.legalName} b={registryName} />
                  ) : (
                    normaliseName(vc.company.legalName)
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-body-sm text-text-secondary">Legal name on registry</dt>
                <dd className="font-mono text-body-sm text-on-surface">
                  {registryName ? <Diff a={registryName} b={vc.company.legalName} /> : 'Not found'}
                </dd>
              </div>
              {Object.entries(inputs).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-body-sm text-text-secondary">{k}</dt>
                  <dd className="font-mono text-body-sm text-on-surface">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card>
            <h2 className="font-headline text-title-lg text-primary">Checks</h2>
            <ul className="mt-md divide-y divide-outline">
              {vc.checks.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-md py-md">
                  <div className="min-w-0">
                    <p className="flex items-center gap-sm text-label-lg font-semibold text-on-surface">
                      {CHECK_LABEL[c.kind] ?? c.kind}
                      <StatusChip
                        tone={c.result === 'PASS' ? 'success' : c.result === 'FAIL' ? 'danger' : 'neutral'}
                      >
                        {c.result.toLowerCase().replace('_', ' ')}
                      </StatusChip>
                    </p>
                    <p className="mt-xs truncate font-mono text-mono-sm text-text-secondary">
                      {JSON.stringify(c.detail)}
                    </p>
                  </div>
                  <span
                    className={
                      c.points > 0
                        ? 'shrink-0 rounded-sm bg-success-container px-sm py-[2px] font-mono text-mono-sm text-on-success-container'
                        : 'shrink-0 rounded-sm bg-surface-container px-sm py-[2px] font-mono text-mono-sm text-text-secondary'
                    }
                  >
                    +{c.points} pts
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="font-headline text-title-lg text-primary">Documents</h2>
            {docs.length ? (
              <ul className="mt-md grid gap-md sm:grid-cols-2">
                {docs.map((d) => (
                  <li
                    key={d.key}
                    className="flex items-center justify-between gap-md rounded border border-outline p-md"
                  >
                    <span className="min-w-0 truncate text-label-md font-semibold text-on-surface">
                      {d.name}
                    </span>
                    <a href={storage.getSignedUrl(d.key)} className="text-label-md text-primary underline">
                      Inspect
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-body-sm text-on-surface">No documents uploaded.</p>
            )}
            {vc.ownerResponse && (
              <p className="mt-2 text-body-sm text-on-surface">
                Owner wrote: &ldquo;{vc.ownerResponse}&rdquo;
              </p>
            )}
          </Card>
          <Card>
            <h2 className="font-headline text-title-lg text-primary">History</h2>
            <ul className="mt-2 space-y-1 text-body-sm">
              {history.map((h) => (
                <li key={h.id}>
                  <span className="font-mono text-text-secondary">{formatDateTime(h.createdAt)}</span> ·{' '}
                  {h.actor.fullName} · {h.action}
                </li>
              ))}
              {!history.length && <li className="text-on-surface">No actions yet.</li>}
            </ul>
          </Card>
        </div>
        <div className="flex flex-col gap-xl">
          <DecidePanel
            caseId={vc.id}
            companyId={vc.companyId}
            computed={vc.tierComputed}
            status={vc.status}
            live={(await currentWorkspace()) === 'LIVE'}
          />
          <Card>
            <h2 className="font-headline text-title-lg text-primary">Members</h2>
            <ul className="mt-2 space-y-1 text-body-sm">
              {vc.company.members.map((m) => (
                <li key={m.id}>
                  {m.user.fullName} · {m.title} · <span className="font-mono">{m.user.email}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="font-headline text-title-lg text-primary">Reports</h2>
            {reports.length ? (
              <ul className="mt-2 space-y-2 text-body-sm">
                {reports.map((r) => (
                  <li key={r.id}>
                    {r.reason.toLowerCase()} · {r.status.toLowerCase()} · &ldquo;{r.details}&rdquo;
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-body-sm text-on-surface">No reports against this company.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
