import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { overview } from '@/server/services/assessments'
import { track } from '@/server/events'
import { Banner, RowList, Section } from '@/components/ui/Misc'
import { PageTop } from '@/components/candidate/PageTop'
import { StatusChip } from '@/components/ui/Chips'
import { LinkButton, Button } from '@/components/ui/Button'

export const metadata = { title: 'Assessments' }

export default async function Assessments() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  const o = await overview(p.id)
  await track('assessment_viewed', {}, { userId: u.id, role: 'CANDIDATE' })
  const live = u.workspace === 'LIVE'
  type Entry = {
    key: string
    name: string
    meta: string
    s: (typeof o.exams)[number] | typeof o.interview
    startHref: string
    available: boolean
    interview: boolean
  }
  const entries: Entry[] = [
    ...o.exams.map((e) => ({
      key: e.skillId,
      name: `${e.name} exam`,
      meta: '10 questions and 1 short task · 20 minutes',
      s: e,
      startHref: `/c/assessments/${e.skillId}/start`,
      available: e.available,
      interview: false,
    })),
    {
      key: 'interview',
      name: `AI interview: ${o.interview.title}`,
      meta: 'Five questions about your work, answered on video · about 15 minutes',
      s: o.interview,
      startHref: '/c/assessments/interview/start',
      available: true,
      interview: true,
    },
  ]
  const inProgress = entries.filter((e) => e.s.action === 'resume')
  const done = entries.filter((e) => e.s.action === 'view' || e.s.action === 'locked')
  const open = entries.filter((e) => e.s.action === 'start')
  const tone = (t: string) =>
    t === 'success' ? 'success' : t === 'warning' ? 'warning' : t === 'info' ? 'info' : 'neutral'

  const row = (e: Entry) => (
    <li key={e.key} className="flex flex-wrap items-center gap-md px-lg py-md sm:px-xl">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold text-on-surface">{e.name}</p>
        <p className="text-body-sm text-text-secondary">{e.meta}</p>
        <div className="mt-xs">
          <StatusChip tone={tone(e.s.tone)}>{e.available ? e.s.label : 'Exam coming soon'}</StatusChip>
        </div>
      </div>
      {!e.available ? null : e.s.action === 'start' ? (
        live ? (
          <Button variant="secondary" size="sm" disabled>
            Not in the pilot yet
          </Button>
        ) : (
          <LinkButton href={e.startHref} variant={o.inProgress ? 'secondary' : 'primary'} size="sm">
            Start
          </LinkButton>
        )
      ) : e.s.action === 'resume' && o.inProgress ? (
        <LinkButton
          href={`/c/assessments/${o.inProgress}/${e.interview ? 'interview' : 'exam'}`}
          variant="accent"
          size="sm"
        >
          Resume
        </LinkButton>
      ) : e.s.action === 'view' && e.s.lastId ? (
        <LinkButton href={`/c/assessments/${e.s.lastId}/result`} variant="secondary" size="sm">
          View result
        </LinkButton>
      ) : (
        <Button variant="secondary" size="sm" disabled>
          {'until' in e.s && e.s.until ? `Retake from ${e.s.until}` : 'Locked'}
        </Button>
      )}
    </li>
  )
  return (
    <div className="flex flex-col gap-xl">
      <PageTop
        title="Skill assessments"
        actions={
          <LinkButton href="/c/profile" variant="ghost" size="sm">
            Edit skills
          </LinkButton>
        }
      >
        Scored by AI from your answers. A MIYO recruiter can review it. Companies see a score only if you
        choose to show it.
      </PageTop>
      {live && (
        <Banner tone="info" title="Not part of the pilot yet">
          Skill checks use a sample scorer, so they are switched off for verified profiles. Your profile and
          pitch are what companies see.
        </Banner>
      )}
      {inProgress.length > 0 && (
        <Section title="In progress" description="Finish this before starting another.">
          <RowList className="border-brand-gold">{inProgress.map(row)}</RowList>
        </Section>
      )}
      <Section
        title="Available"
        description="An exam score of 70 or more adds a verified badge. One attempt every 30 days."
      >
        {open.length ? (
          <RowList>{open.map(row)}</RowList>
        ) : (
          <p className="text-body-md text-on-surface">
            {o.exams.length
              ? 'Nothing new to take right now.'
              : 'None of your skills has an exam yet. Exams exist for React, TypeScript, Node.js, Go, SQL, Python, AWS and Kubernetes.'}
          </p>
        )}
      </Section>
      {done.length > 0 && (
        <Section title="Completed">
          <RowList>{done.map(row)}</RowList>
        </Section>
      )}
    </div>
  )
}
