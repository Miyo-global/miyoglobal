import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { ConsentClient } from './ConsentClient'

export const metadata = { title: 'Before you start' }

export default async function Start({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ testLimitSec?: string }>
}) {
  const { id } = await params
  const sp = await searchParams
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  const interview = id === 'interview'
  const skill = interview ? null : await db.skill.findUnique({ where: { id } })
  if (!interview && !skill) notFound()
  return (
    <ConsentClient
      type={interview ? 'INTERVIEW' : 'EXAM'}
      skillId={skill?.id}
      title={interview ? `AI interview: ${p.currentTitle}` : `${skill!.name} exam`}
      testLimitSec={
        process.env.DEMO_TOOLS_ENABLED === 'true' && sp.testLimitSec ? Number(sp.testLimitSec) : undefined
      }
    />
  )
}
