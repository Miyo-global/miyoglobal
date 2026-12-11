import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { overview } from '@/server/services/assessments'
import { track } from '@/server/events'
import { Card, Banner } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { LinkButton, Button } from '@/components/ui/Button'

export const metadata = { title: 'Assessments' }

export default async function Assessments() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  const o = await overview(p.id)
  await track('assessment_viewed', {}, { userId: u.id, role: 'CANDIDATE' })
  const row = (
    key: string,
    name: string,
    s: (typeof o.exams)[number] | typeof o.interview,
    startHref: string,
    available = true,
  ) => (
    <li key={key} className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-on-surface">{name}</p>
        <div className="mt-1">
          <StatusChip
            tone={
              s.tone === 'success'
                ? 'success'
                : s.tone === 'warning'
                  ? 'warning'
                  : s.tone === 'info'
                    ? 'info'
                    : 'neutral'
            }
          >
            {available ? s.label : 'Exam coming soon'}
          </StatusChip>
        </div>
      </div>
      {!available ? null : s.action === 'start' ? (
        <LinkButton href={startHref} variant="secondary" size="sm">
          Start
        </LinkButton>
      ) : s.action === 'resume' && o.inProgress ? (
        <LinkButton
          href={`/c/assessments/${o.inProgress}/${key === 'interview' ? 'interview' : 'exam'}`}
          variant="primary"
          size="sm"
        >
          Resume
        </LinkButton>
      ) : s.action === 'view' && s.lastId ? (
        <LinkButton href={`/c/assessments/${s.lastId}/result`} variant="ghost" size="sm">
          View result
        </LinkButton>
      ) : (
        <Button variant="secondary" size="sm" disabled>
          {'until' in s && s.until ? `Retake from ${s.until}` : 'Locked'}
        </Button>
      )}
    </li>
  )
  return (
    <div className="space-y-4">
      <h1 className="font-headline text-headline-lg-mobile text-primary">Assessments</h1>
      <p className="text-body-md text-on-surface">
        Scored by AI from your answers. A MIYO recruiter can review it. Companies see a score only if you
        choose to show it.
      </p>
      {o.inProgress && (
        <Banner tone="info">You have an assessment in progress. Finish it before starting another.</Banner>
      )}
      <Card>
        <h2 className="font-headline text-headline-md text-primary">Skill exams</h2>
        {o.exams.length ? (
          <ul className="divide-y divide-outline">
            {o.exams.map((e) =>
              row(e.skillId, `${e.name} exam`, e, `/c/assessments/${e.skillId}/start`, e.available),
            )}
          </ul>
        ) : (
          <p className="mt-2 text-body-md text-on-surface">
            None of your skills has an exam yet. Exams exist for React, TypeScript, Node.js, Go, SQL, Python,
            AWS and Kubernetes.
          </p>
        )}
        <p className="mt-2 text-body-sm text-text-secondary">
          10 questions and 1 short task, 20 minutes. 70 or more adds a verified badge.{' '}
          <Link href="/c/profile" className="text-primary underline">
            Edit skills
          </Link>
        </p>
      </Card>
      <Card>
        <h2 className="font-headline text-headline-md text-primary">AI interview</h2>
        <ul className="divide-y divide-outline">
          {row(
            'interview',
            `AI interview: ${o.interview.title}`,
            o.interview,
            '/c/assessments/interview/start',
          )}
        </ul>
        <p className="mt-2 text-body-sm text-text-secondary">
          Five questions about your work, answered on video. About 15 minutes.
        </p>
      </Card>
    </div>
  )
}
