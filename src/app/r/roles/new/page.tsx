import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { recruiterContext } from '@/server/services/company'
import { roleFormContext } from '@/server/services/role-form'
import { PageHeader } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { RoleForm } from '@/components/recruiter/RoleForm'
import { CompanyBanner } from '@/components/recruiter/CompanyBanner'

export const metadata = { title: 'New role' }

export default async function NewRole() {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const f = await roleFormContext(ctx)
  const inr = ctx.company.billingCurrency === 'INR'
  return (
    <div className="flex flex-col gap-lg">
      <PageHeader
        title="New role"
        kicker={ctx.company.displayName}
        actions={
          <LinkButton href="/r/roles" variant="ghost">
            Cancel
          </LinkButton>
        }
      >
        Four short steps. Save a draft at any point and publish when the checklist is complete.
      </PageHeader>
      <CompanyBanner status={ctx.company.verificationStatus} />
      <RoleForm
        {...f}
        initial={{
          title: '',
          roleFamily: 'ENGINEERING',
          seniority: 'MID',
          employmentType: 'FULL_TIME',
          contractMonths: null,
          openings: 1,
          hiringManagerId: u.id,
          requiredSkills: [],
          niceSkills: [],
          payCurrency: ctx.company.billingCurrency,
          payPeriod: inr ? 'YEAR' : 'MONTH',
          payMin: 0,
          payMax: 0,
          city: ctx.company.city,
          country: ctx.company.country === 'AE' ? 'AE' : 'IN',
          workMode: 'HYBRID',
          noticeMaxDays: 60,
          summary: '',
          responsibilities: [''],
          mustHaves: [''],
          niceToHaves: [],
          asyncQuestions: [],
        }}
      />
    </div>
  )
}
