import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { ownAssessment, publicItems, sweep } from '@/server/services/assessments'
import { InterviewClient } from './InterviewClient'

export const metadata = { title: 'AI interview' }

export default async function Interview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  await sweep(p.id)
  const a = await ownAssessment(p.id, id)
  if (a.status !== 'IN_PROGRESS') redirect(`/c/assessments/${id}/result`)
  return <InterviewClient id={a.id} title={a.targetRoleTitle ?? ''} items={publicItems(a.items)} />
}
