import { notFound } from 'next/navigation'
import { db, json } from '@/server/db'
import Link from 'next/link'
import { Card } from '@/components/ui/Misc'
import { ArrowLeft } from '@/components/icons'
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
    <div className="flex flex-col gap-xl">
      <Link
        href="/admin/select"
        className="inline-flex items-center gap-xs text-label-md text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Back to MIYO Select queue
      </Link>
      <header className="flex flex-col justify-between gap-md md:flex-row md:items-start">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">
            {r.role.title}: {r.company.displayName}
          </h1>
          <p className="mt-xs text-body-sm text-text-secondary">
            <span className="font-mono">{r.role.ref}</span> · Due {r.dueAt ? formatDate(r.dueAt) : '-'} ·
            Assigned {desk?.fullName ?? 'nobody'} · Target: 3 to 5 consented candidates
          </p>
        </div>
        <StatusChip tone={tone}>{label}</StatusChip>
      </header>
      <SelectEditor
        brief={
          <Card>
            <h2 className="font-headline text-title-lg text-primary">Role brief</h2>
            <ul className="mt-md list-disc pl-xl text-body-sm text-on-surface">
              {brief.mustHaves.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <div className="mt-md flex flex-col gap-xs text-body-sm text-text-secondary">
              <p>Deal-breakers: {brief.dealBreakers || 'None'}</p>
              <p>Ideal: {brief.idealBackground || 'Not given'}</p>
              <p>
                Availability:{' '}
                <span className="font-mono">{brief.interviewAvailability.join(', ') || 'Not given'}</span>
              </p>
              <p>Notes: {brief.hiringManagerNotes || 'None'}</p>
            </div>
          </Card>
        }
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
