import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { ownAssessment, publicItems, sweep } from '@/server/services/assessments'
import { ExamClient } from './ExamClient'

export const metadata = { title: 'Exam' }

export default async function Exam({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  await sweep(p.id)
  const a = await ownAssessment(p.id, id)
  if (a.status !== 'IN_PROGRESS') redirect(`/c/assessments/${id}/result?auto=1`)
  const t = await now()
  return (
    <ExamClient
      id={a.id}
      skill={a.skill?.name ?? ''}
      items={publicItems(a.items)}
      remainingSec={Math.max(0, Math.round((a.deadlineAt!.getTime() - t.getTime()) / 1000))}
    />
  )
}
