import { pageUser } from '@/server/auth/session'
import { currentWorkspace } from '@/server/workspace'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db, json } from '@/server/db'
import { deskView, EMPTY_BRIEF, type Brief, type Evidence } from '@/server/services/select'
import { Banner, Card } from '@/components/ui/Misc'
import { ArrowLeft } from '@/components/icons'
import { StatusChip } from '@/components/ui/Chips'
import { SELECT_STATUS } from '@/lib/select-status'
import { SELECT_REMEDY } from '@/lib/select-terms'
import { formatDate, formatDateTimeLong, zoneFor } from '@/lib/dates'
import { SelectEditor } from './SelectEditor'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatMoney } from '@/lib/money'
import type { Currency } from '@/lib/types'

export const metadata = { title: 'Select request' }

export default async function AdminSelectDetail({ params }: { params: Promise<{ id: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const { id } = await params
  const view = await deskView(id)
  if (!view) notFound()
  const { r, t } = view
  const brief = json<Brief>(r.brief, EMPTY_BRIEF)
  const zone = zoneFor(r.company.country)
  const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
  const desk = r.assignedAdminId ? await db.user.findUnique({ where: { id: r.assignedAdminId } }) : null
  const overdue = ['SUBMITTED', 'IN_PROGRESS'].includes(r.status) && !!r.dueAt && r.dueAt < t
  const live = (await currentWorkspace()) === 'LIVE'
  const cur = r.feeCurrency as Currency
  // Fee status: verified orders are paid by bank transfer and recorded by the desk; sample orders use test payments.
  let fee: { text: string; tone: 'success' | 'warning' | 'neutral' | 'danger' }
  if (live) {
    const [ext, invoices] = await Promise.all([
      db.externalPayment.findMany({ where: { requestId: r.id, reversedAt: null } }),
      db.paymentRequest.findMany({ where: { requestId: r.id, cancelledAt: null } }),
    ])
    fee = ext.some((x) => x.refundedAt)
      ? { text: 'Refunded', tone: 'neutral' }
      : ext.length
        ? { text: `Received, ref ${ext[0].reference}`, tone: 'success' }
        : invoices.length
          ? { text: `Invoice ${invoices[0].number} issued, transfer not recorded`, tone: 'warning' }
          : { text: 'No payment recorded', tone: 'warning' }
  } else {
    const pay = r.paymentId ? await db.payment.findUnique({ where: { id: r.paymentId } }) : null
    fee = !pay
      ? { text: 'Not paid', tone: 'warning' }
      : pay.refundedAt
        ? { text: 'Test payment refunded', tone: 'neutral' }
        : pay.status === 'SUCCEEDED'
          ? { text: 'Test payment received', tone: 'success' }
          : { text: `Test payment ${pay.status.toLowerCase()}`, tone: 'warning' }
  }
  const showable = view.entries.filter((x) => !x.lost)
  const blockers = [
    ...(showable.length < 3
      ? [`Needs ${3 - showable.length} more ${3 - showable.length === 1 ? 'person' : 'people'} (3 to 5)`]
      : []),
    ...showable
      .filter((x) => !x.e.publishedAt && (x.block || x.missing.length))
      .map(
        (x) =>
          `${x.e.candidate.firstName} ${x.e.candidate.lastName}: ${
            x.block ? 'permission or profile not cleared' : `missing ${x.missing.join(', ')}`
          }`,
      ),
  ]
  const both = showable.filter((x) => !x.shortlist.block && !x.introduction.block).length
  return (
    <div className="flex flex-col gap-xl">
      <Link
        href="/admin/select"
        className="inline-flex min-h-[44px] items-center gap-xs self-start text-label-md text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> MIYO Select
      </Link>
      <header className="-mt-md flex flex-wrap items-start justify-between gap-md">
        <div className="min-w-0">
          <h1 className="break-words font-heading text-h1 text-primary">
            {r.role.title}: {r.company.displayName}
          </h1>
          <p className="mt-xs text-body-md text-text-secondary">
            {r.role.ref} · last contact {r.lastContactAt ? formatDateTimeLong(r.lastContactAt) : 'not logged'}
          </p>
        </div>
        <StatusChip tone={tone}>{label}</StatusChip>
      </header>
      {overdue && (
        <Banner tone="danger" title="Overdue">
          {SELECT_REMEDY}
        </Banner>
      )}
      {view.owed > 0 && (
        <Banner tone="warning" title="Replacement owed">
          {view.owed === 1 ? 'One replacement is' : `${view.owed} replacements are`} owed to this company.
        </Banner>
      )}
      <Card className="!py-md">
        <dl className="grid grid-cols-1 gap-x-xl gap-y-md sm:grid-cols-2 xl:grid-cols-4">
          <div className="min-w-0">
            <dt className="text-label-sm text-text-secondary">Due</dt>
            <dd className="text-body-md font-semibold text-on-surface">
              {r.dueAt ? formatDateTimeLong(r.dueAt, zone) : 'Not started'}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-label-sm text-text-secondary">Owner</dt>
            <dd className="text-body-md font-semibold text-on-surface">{desk?.fullName ?? 'Nobody yet'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-label-sm text-text-secondary">Fee {formatMoney(r.feeMinor, cur)} plus tax</dt>
            <dd className="mt-xs">
              <StatusChip tone={fee.tone}>{fee.text}</StatusChip>
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-label-sm text-text-secondary">Both permissions given</dt>
            <dd className="tabular text-body-md font-semibold text-on-surface">
              {both} of {showable.length}
            </dd>
          </div>
        </dl>
        {view.editable && (
          <div className="mt-md border-t border-outline pt-md">
            <p className="text-label-sm text-text-secondary">Before you can publish</p>
            {blockers.length ? (
              <ul className="mt-xs flex flex-col gap-xs text-body-sm text-on-surface">
                {blockers.map((b) => (
                  <li key={b} className="flex gap-sm">
                    <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-warning" aria-hidden />
                    <span className="min-w-0 break-words">{b}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-xs text-body-sm text-success">Nothing is blocking publication.</p>
            )}
          </div>
        )}
      </Card>
      <SelectEditor
        id={r.id}
        status={r.status}
        editable={view.editable}
        mustHaves={brief.mustHaves}
        stats={json(r.stats, { scored: 0, contacted: 0, interested: 0, screened: 0 })}
        brief={
          <>
            <Card>
              <h2 className="font-heading text-title-lg text-primary">
                Brief{r.briefVersion > 1 ? `, version ${r.briefVersion}` : ''}
              </h2>
              <ul className="mt-md list-disc pl-lg text-body-md text-on-surface">
                {brief.mustHaves.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              <dl className="mt-md flex flex-col gap-sm text-body-sm">
                {(
                  [
                    ['Deal-breakers', brief.dealBreakers || 'None'],
                    ['Ideal background', brief.idealBackground || 'Not given'],
                    ['Interview times', brief.interviewAvailability.join(', ') || 'Not given'],
                    ['Notes', brief.hiringManagerNotes || 'None'],
                    ['Approved', r.approvedAt ? formatDateTimeLong(r.approvedAt, zone) : 'Not yet'],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-text-secondary">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card>
              <h2 className="font-heading text-title-lg text-primary">Delivery cost (internal)</h2>
              <p className="mt-xs text-body-sm text-text-secondary">
                {r.deskMinutes === null
                  ? 'Not recorded yet.'
                  : `${Math.round(r.deskMinutes / 6) / 10} desk hours · ${formatMoney(r.deliveryCostMinor ?? 0, r.feeCurrency as Currency)} outside costs`}
              </p>
              <div className="mt-md">
                <ActionButton
                  url={`/api/admin/select/${r.id}/cost`}
                  label="Record time and cost"
                  size="sm"
                  extra={[
                    {
                      name: 'deskMinutes',
                      label: 'Desk minutes so far',
                      type: 'number',
                      initial: String(r.deskMinutes ?? 0),
                    },
                    {
                      name: 'deliveryCostMinor',
                      label: `Outside costs in ${r.feeCurrency === 'AED' ? 'fils' : 'paise'} (job boards, tools)`,
                      type: 'number',
                      initial: String(r.deliveryCostMinor ?? 0),
                    },
                  ]}
                  done="Saved."
                />
              </div>
            </Card>
          </>
        }
        entries={view.entries.map(({ e, block, lost, missing, shortlist, introduction }) => ({
          id: e.id,
          name: `${e.candidate.firstName} ${e.candidate.lastName}`,
          title: e.candidate.currentTitle,
          rank: e.rank,
          score: e.score,
          whyPicked: e.whyPicked,
          strengths: json<string[]>(e.strengths, []),
          worthAsking: json<string[]>(e.worthAsking, []),
          evidence: json<Evidence[]>(e.mustHaveEvidence, []),
          availability: e.availability,
          checked: e.availabilityCheckedAt ? formatDate(e.availabilityCheckedAt) : null,
          decision: e.decision,
          passReason: e.passReason,
          published: !!e.publishedAt,
          block,
          lost,
          missing,
          shortlist,
          introduction,
        }))}
      />
    </div>
  )
}
