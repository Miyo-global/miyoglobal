import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { Banner, EmptyState, PageHeader, RowList } from '@/components/ui/Misc'
import { StatusChip, type Tone } from '@/components/ui/Chips'
import { Webhook } from '@/components/icons'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/dates'

export const metadata = { title: 'Webhooks' }

const STATUS: Record<string, [string, Tone]> = {
  MOCK_SENT: ['Simulated, not sent', 'info'],
  SENT: ['Delivered', 'success'],
  FAILED: ['Delivery failed', 'danger'],
}

export default async function Webhooks({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const rows = await db.outboundWebhook.findMany({
    include: { match: { include: { role: true, candidate: true } } },
    orderBy: { createdAt: 'desc' },
  })
  const sel = rows.find((w) => w.id === sp.id) ?? rows[0]
  const mocked = rows.some((w) => w.status === 'MOCK_SENT')
  const status = (s: string) => STATUS[s] ?? [s, 'neutral' as Tone]
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="ATS webhooks">
        Outbound hire events for the applicant tracking system, with the signature header and JSON payload
        (demo environment).
      </PageHeader>
      {mocked && (
        <Banner tone="info" title="Mock sends">
          Rows marked Simulated were signed and stored but never left MIYO.
        </Banner>
      )}
      {rows.length ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <RowList label="Webhooks" className="overflow-hidden">
            {rows.map((w) => {
              const [label, tone] = status(w.status)
              const on = sel?.id === w.id
              return (
                <li key={w.id} data-testid="webhook-row" className={cn(on && 'bg-surface')}>
                  <Link
                    href={`/admin/webhooks?id=${w.id}`}
                    aria-current={on ? 'true' : undefined}
                    data-signature={w.signature}
                    className={cn(
                      'flex min-h-[64px] flex-col items-start gap-xs border-l-[3px] px-lg py-md transition-colors duration-fast hover:bg-surface sm:flex-row sm:items-center sm:justify-between sm:gap-md',
                      on ? 'border-primary' : 'border-transparent',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold text-on-surface">
                        Hire · {w.match.candidate.firstName} {w.match.candidate.lastName}
                      </span>
                      <span className="tabular block text-body-sm text-text-secondary">
                        {w.match.role.ref} · {formatDateTime(new Date(w.timestamp * 1000))}
                      </span>
                    </span>
                    <StatusChip tone={tone}>{label}</StatusChip>
                  </Link>
                </li>
              )
            })}
          </RowList>
          {sel && (
            <section
              aria-labelledby="payload"
              className="flex min-w-0 flex-col gap-md rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px] lg:sticky lg:top-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <h2 id="payload" className="font-heading text-h3 text-primary">
                  Payload viewer · {sel.match.role.ref}
                </h2>
                <StatusChip tone={status(sel.status)[1]}>{status(sel.status)[0]}</StatusChip>
              </div>
              <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-md gap-y-xs text-body-sm">
                <dt className="text-text-secondary">Event</dt>
                <dd>Hire recorded</dd>
                <dt className="text-text-secondary">Target</dt>
                <dd className="break-all">{sel.target}</dd>
                <dt className="text-text-secondary">Signed at</dt>
                <dd className="tabular">{formatDateTime(new Date(sel.timestamp * 1000))}</dd>
                <dt className="text-text-secondary">Response</dt>
                <dd>{sel.responseCode ?? (sel.status === 'MOCK_SENT' ? 'None, not sent' : 'None')}</dd>
              </dl>
              <div className="min-w-0">
                <p className="text-label-sm text-text-secondary">HMAC signature</p>
                <p className="tabular mt-xs break-all rounded-lg bg-surface-container px-md py-sm text-body-sm">
                  X-MIYO-Signature: sha256={sel.signature}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-label-sm text-text-secondary">JSON payload</p>
                <pre className="tabular mt-xs max-h-[420px] overflow-auto whitespace-pre-wrap break-all rounded-lg bg-deep-navy p-md text-body-sm text-on-primary">
                  {JSON.stringify(json(sel.payload, {}), null, 2)}
                </pre>
              </div>
            </section>
          )}
        </div>
      ) : (
        <EmptyState icon={Webhook}>No hires sent to the ATS yet.</EmptyState>
      )}
    </div>
  )
}
