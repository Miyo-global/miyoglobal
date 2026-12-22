import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { homeFor } from '@/server/auth/token'
import { safeNext } from '@/server/services/auth'
import { onboardingState } from '@/server/services/onboarding'
import { db } from '@/server/db'
import { DemoBanner } from '@/components/ui/DemoBanner'
import { ToastProvider } from '@/components/ui/Toast'
import { Wordmark } from '@/components/shell/Wordmark'
import { CandidateOnboarding } from './CandidateOnboarding'
import { CompanyOnboarding } from './CompanyOnboarding'

export const metadata = { title: 'Set up' }
export const dynamic = 'force-dynamic'

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const u = await pageUser(undefined, { allowOnboarding: true })
  if (u.role === 'ADMIN') redirect('/admin')
  const next = safeNext((await searchParams).next, u.role)
  if (u.onboardingStep === 'DONE') redirect(next ?? homeFor(u.role))
  if (u.role === 'RECRUITER') {
    const m = await db.companyMember.findFirst({ where: { userId: u.id } })
    if (m) redirect(m.status === 'ACTIVE' ? '/r/home' : '/onboarding/join-requested')
  }
  const state = await onboardingState(u)
  const candidate = u.role === 'CANDIDATE'
  const skills = candidate
    ? await db.skill.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, category: true, hasExam: true },
      })
    : []
  // Skill exams are closed for verified people during the pilot, so setup must not promise one.
  const exams = u.workspace !== 'LIVE'
  const catalog = skills.map((s) => ({ ...s, hasExam: s.hasExam && exams }))
  const d = 'draft' in state ? state.draft : null
  const open = (d?.openToCountries as string[] | undefined) ?? []
  const [first = '', ...rest] = u.fullName.split(' ')
  return (
    <ToastProvider>
      <DemoBanner name={u.fullName} role={u.role} live={u.workspace === 'LIVE'} />
      <div className="min-h-dvh bg-surface pb-3xl">
        <header
          className={`mx-auto flex h-16 items-center px-lg lg:h-20 ${candidate ? 'max-w-[640px] sm:px-0 lg:max-w-[1080px] lg:px-lg' : 'max-w-[760px]'}`}
        >
          <Wordmark href="/onboarding" />
        </header>
        <main
          id="main"
          className={
            candidate
              ? 'mx-auto max-w-[1080px] lg:px-lg'
              : 'mx-auto max-w-[760px] rounded-none border-y border-outline bg-surface-card px-lg py-xl sm:rounded-xl sm:border sm:p-2xl'
          }
        >
          {candidate ? (
            <CandidateOnboarding
              userId={u.id}
              initialStep={state.step}
              catalog={catalog}
              initial={{
                firstName: d?.firstName ?? first,
                lastName: d?.lastName ?? rest.join(' '),
                currentTitle: d?.currentTitle ?? '',
                roleFamily: d?.roleFamily ?? '',
                yearsExperience: d ? String(d.yearsExperience) : '',
                city: d?.city ?? '',
                country: d?.country ?? '',
                openTo: open.length > 1 ? 'BOTH' : (open[0] ?? d?.country ?? ''),
                skills: (d?.skills ?? []).map((s) => ({
                  skillId: s.skillId,
                  name: s.skill.name,
                  hasExam: s.skill.hasExam && exams,
                  level: s.level,
                  years: s.years,
                })),
                payAmount: '',
                payCurrency: d?.expectedPayCurrency ?? 'INR',
                noticePeriodDays: '',
                workModes: [],
              }}
            />
          ) : (
            <CompanyOnboarding
              email={u.email}
              next={next}
              domain={'domain' in state ? (state.domain ?? '') : ''}
              freeMail={'freeMail' in state ? !!state.freeMail : false}
              taken={'taken' in state ? (state.taken ?? null) : null}
              defaultCountry={u.country === 'AE' ? 'AE' : 'IN'}
            />
          )}
        </main>
      </div>
    </ToastProvider>
  )
}
