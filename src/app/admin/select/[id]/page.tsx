import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db, json } from '@/server/db'
import { deskView, EMPTY_BRIEF, type Brief, type Evidence } from '@/server/services/select'
import { Card } from '@/components/ui/Misc'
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
  return (
    <div className="flex flex-col gap-xl">
      <Link href="/admin/select" className="inline-flex items-center gap-xs text-label-md text-primary">
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> MIYO Select
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
            {r.role.title}: {r.company.displayName}
          </h1>
          <p className="mt-xs text-body-sm text-text-secondary">
            {r.role.ref} · {r.dueAt ? `due ${formatDateTimeLong(r.dueAt, zone)}` : 'not started'} · owner{' '}
            {desk?.fullName ?? 'nobody'} · last contact{' '}
            {r.lastContactAt ? formatDateTimeLong(r.lastContactAt) : 'not logged'}
          </p>
          {view.owed > 0 && (
            <p className="mt-sm text-body-md font-semibold text-warning">
              {view.owed === 1 ? 'One replacement is' : `${view.owed} replacements are`} owed to this company.
            </p>
          )}
          {overdue && (
            <p className="mt-sm text-body-md font-semibold text-danger">Overdue. {SELECT_REMEDY}</p>
          )}
        </div>
        <StatusChip tone={tone}>{label}</StatusChip>
      </header>
      <SelectEditor
        id={r.id}
        status={r.status}
        editable={view.editable}
        mustHaves={brief.mustHaves}
        stats={json(r.stats, { scored: 0, contacted: 0, interested: 0, screened: 0 })}
        brief={
          <>
            <Card>
              <h2 className="font-title text-title-lg text-primary">Delivery cost (internal)</h2>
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
            <Card>
              <h2 className="font-title text-title-lg text-primary">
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
