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
  const skills = await db.skill.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, hasExam: true },
  })
  return (
    <ToastProvider>
      <DemoBanner name={u.fullName} role={u.role} live={u.workspace === 'LIVE'} />
      <header
        className={`mx-auto flex h-14 items-center px-4 lg:h-20 lg:px-0 ${u.role === 'CANDIDATE' ? 'max-w-candidate lg:max-w-[640px]' : 'max-w-[760px]'}`}
      >
        <Wordmark href="/onboarding" />
      </header>
      <main
        id="main"
        className={`mx-auto px-4 pb-16 pt-4 lg:mb-2xl lg:rounded-xl lg:border lg:border-outline lg:bg-surface-card lg:p-2xl lg:shadow-1 ${u.role === 'CANDIDATE' ? 'max-w-candidate lg:max-w-[640px]' : 'max-w-[760px]'}`}
      >
        {u.role === 'CANDIDATE' ? (
          <CandidateOnboarding
            initialStep={state.step}
            fullName={u.fullName}
            draft={
              'draft' in state && state.draft
                ? {
                    firstName: state.draft.firstName,
                    lastName: state.draft.lastName,
                    currentTitle: state.draft.currentTitle,
                    roleFamily: state.draft.roleFamily,
                    yearsExperience: state.draft.yearsExperience,
                    city: state.draft.city,
                    country: state.draft.country,
                    openTo: (() => {
                      const o = (state.draft.openToCountries as string[]) ?? []
                      return o.length > 1 ? 'BOTH' : (o[0] ?? state.draft.country)
                    })(),
                    skills: state.draft.skills.map((s) => ({
                      skillId: s.skillId,
                      name: s.skill.name,
                      hasExam: s.skill.hasExam,
                      level: s.level,
                      years: s.years,
                    })),
                    payCurrency: state.draft.expectedPayCurrency,
                  }
                : null
            }
            catalog={skills}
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
    </ToastProvider>
  )
}
