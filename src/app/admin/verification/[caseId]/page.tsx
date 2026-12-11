import { notFound } from 'next/navigation'
import { db, json } from '@/server/db'
import { storage } from '@/server/adapters/storage'
import { Card, PageHeader } from '@/components/ui/Misc'
import { Chip, StatusChip, TrustBadge } from '@/components/ui/Chips'
import { CHECK_LABEL, ENTITY_LABEL, FLAG_LABEL, normaliseName } from '@/lib/verification-rules'
import { formatDateTime } from '@/lib/dates'
import { DecidePanel } from './DecidePanel'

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
  const { caseId } = await params
  const vc = await db.verificationCase.findUnique({
    where: { id: caseId },
    include: { company: { include: { members: { include: { user: true } } } }, checks: true },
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
  const docs = json<{ key: string; name: string; at: string }[]>(vc.documents, [])
  return (
    <div className="space-y-6">
      <PageHeader title={vc.company.displayName} kicker="Verification case">
        {ENTITY_LABEL[vc.company.entityType]} · {vc.company.country} · submitted{' '}
        {formatDateTime(vc.submittedAt)}
      </PageHeader>
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip
          tone={vc.status === 'MANUAL_REVIEW' ? 'warning' : vc.status === 'REJECTED' ? 'danger' : 'success'}
        >
          {vc.status.replace('_', ' ').toLowerCase()}
        </StatusChip>
        <span className="font-mono text-body-md">Score {vc.score}</span>
        <TrustBadge tier={vc.tierComputed} />
        {json<string[]>(vc.redFlags, []).map((f) => (
          <Chip key={f} className="border-danger-container bg-danger-container text-danger">
            {FLAG_LABEL[f] ?? f}
          </Chip>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <h2 className="text-title-md text-on-surface">Entered vs registry</h2>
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
            <h2 className="text-title-md text-on-surface">Checks</h2>
            <ul className="mt-2 divide-y divide-outline">
              {vc.checks.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 py-2 text-body-sm">
                  <span className="w-48 font-medium text-on-surface">{CHECK_LABEL[c.kind] ?? c.kind}</span>
                  <StatusChip
                    tone={c.result === 'PASS' ? 'success' : c.result === 'FAIL' ? 'danger' : 'neutral'}
                  >
                    {c.result.toLowerCase().replace('_', ' ')}
                  </StatusChip>
                  <span className="font-mono">+{c.points}</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-text-secondary">
                    {JSON.stringify(c.detail)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="text-title-md text-on-surface">Documents</h2>
            {docs.length ? (
              <ul className="mt-2 space-y-1 text-body-sm">
                {docs.map((d) => (
                  <li key={d.key}>
                    <a href={storage.getSignedUrl(d.key)} className="text-primary underline">
                      {d.name}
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
            <h2 className="text-title-md text-on-surface">History</h2>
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
        <div className="space-y-6">
          <DecidePanel
            caseId={vc.id}
            companyId={vc.companyId}
            computed={vc.tierComputed}
            status={vc.status}
          />
          <Card>
            <h2 className="text-title-md text-on-surface">Members</h2>
            <ul className="mt-2 space-y-1 text-body-sm">
              {vc.company.members.map((m) => (
                <li key={m.id}>
                  {m.user.fullName} · {m.title} · <span className="font-mono">{m.user.email}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="text-title-md text-on-surface">Reports</h2>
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
