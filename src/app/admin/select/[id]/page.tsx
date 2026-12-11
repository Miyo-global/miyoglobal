import { notFound } from 'next/navigation'
import { db, json } from '@/server/db'
import { PageHeader, Card } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { SELECT_STATUS } from '@/lib/select-status'
import { formatDate } from '@/lib/dates'
import type { Brief } from '@/server/services/select'
import { SelectEditor } from './SelectEditor'

export const metadata = { title: 'Select request' }

export default async function AdminSelectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const r = await db.selectRequest.findUnique({
    where: { id },
    include: {
      role: true,
      company: true,
      entries: { include: { candidate: true }, orderBy: { rank: 'asc' } },
    },
  })
  if (!r) notFound()
  const brief = json<Brief>(r.brief, {
    mustHaves: [],
    dealBreakers: '',
    idealBackground: '',
    interviewAvailability: [],
    hiringManagerNotes: '',
  })
  const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
  const desk = r.assignedAdminId ? await db.user.findUnique({ where: { id: r.assignedAdminId } }) : null
  return (
    <div className="space-y-6">
      <PageHeader
        title={`${r.company.displayName}: ${r.role.title}`}
        kicker="MIYO Select"
        actions={<StatusChip tone={tone}>{label}</StatusChip>}
      >
        <span className="font-mono">{r.role.ref}</span> · due {r.dueAt ? formatDate(r.dueAt) : '-'} · assigned{' '}
        {desk?.fullName ?? 'nobody'}
      </PageHeader>
      <Card>
        <h2 className="text-title-md text-on-surface">Brief</h2>
        <div className="mt-2 grid gap-3 text-body-sm sm:grid-cols-2">
          <ul className="list-disc pl-5">
            {brief.mustHaves.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <div className="space-y-1">
            <p>Deal-breakers: {brief.dealBreakers || 'None'}</p>
            <p>Ideal: {brief.idealBackground || 'Not given'}</p>
            <p>
              Availability:{' '}
              <span className="font-mono">{brief.interviewAvailability.join(', ') || 'Not given'}</span>
            </p>
            <p>Notes: {brief.hiringManagerNotes || 'None'}</p>
          </div>
        </div>
      </Card>
      <SelectEditor
        id={r.id}
        status={r.status}
        stats={json(r.stats, { scored: 0, contacted: 0, interested: 0, screened: 0 })}
        entries={r.entries.map((e) => ({
          id: e.id,
          name: `${e.candidate.firstName} ${e.candidate.lastName}`,
          title: e.candidate.currentTitle,
          rank: e.rank,
          score: e.score,
          whyPicked: e.whyPicked,
          strengths: json<string[]>(e.strengths, []),
          worthAsking: json<string[]>(e.worthAsking, []),
          confirmed: !!e.candidateConfirmedAt,
          decision: e.decision,
        }))}
      />
    </div>
  )
}
