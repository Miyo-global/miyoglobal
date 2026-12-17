import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { recruiterContext, tierTooltip } from '@/server/services/company'
import { currentCase } from '@/server/services/verification'
import { json } from '@/server/db'
import { Card, CompanyMark, DefList, PageHeader } from '@/components/ui/Misc'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { CompanyBanner } from '@/components/recruiter/CompanyBanner'
import { ChevronRight, Lock } from '@/components/icons'
import { formatDate } from '@/lib/dates'
import { ENTITY_LABEL } from '@/lib/verification-rules'
import { CompanyForm } from './CompanyForm'

export const metadata = { title: 'Company' }

const STATUS: Record<string, [string, 'success' | 'warning' | 'danger' | 'info' | 'neutral', string]> = {
  VERIFIED: ['Approved', 'success', 'Your verified badge shows on every role.'],
  MANUAL_REVIEW: [
    'Under review',
    'warning',
    'A MIYO reviewer is checking your registration. Expect an answer within one working day.',
  ],
  PENDING: ['Submitted', 'info', 'Checks are running on the details you submitted.'],
  REJECTED: ['Rejected', 'danger', 'Write to beta@miyoglobal.com if you think this is wrong.'],
  SUSPENDED: ['Suspended', 'danger', 'Roles and match requests are paused. Write to beta@miyoglobal.com.'],
  UNVERIFIED: [
    'Draft: not submitted',
    'neutral',
    'Verify to publish roles and request matches. It takes about 5 minutes.',
  ],
}

export default async function CompanyPage() {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const c = ctx.company
  const vc = await currentCase(c.id)
  const [label, tone, explain] = STATUS[c.verificationStatus] ?? STATUS.UNVERIFIED
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title={c.displayName} kicker="Company">
        <span className="inline-flex flex-wrap items-center gap-x-md gap-y-xs">
          <StatusChip tone={tone}>{label}</StatusChip>
          <span>
            {c.domain} · {c.city}, {c.country === 'AE' ? 'UAE' : 'India'} · {c.sizeBand} employees
          </span>
        </span>
      </PageHeader>
      <CompanyBanner
        status={c.verificationStatus}
        flags={json<string[]>(vc?.redFlags, [])}
        infoRequest={vc?.status === 'INFO_REQUESTED' ? vc.infoRequest : null}
        adminNote={vc?.adminNote}
      />
      <div className="grid gap-xl lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="flex min-w-0 flex-col gap-xl">
          <Card>
            <div className="mb-lg flex flex-wrap items-center gap-md">
              <CompanyMark text={c.logoMonogram} size={48} />
              <div className="min-w-0">
                <h2 className="font-heading text-h3 text-primary">Public profile</h2>
                <p className="text-body-sm text-text-secondary">
                  What candidates see on your roles and pitches.
                </p>
              </div>
            </div>
            <CompanyForm
              canEdit={ctx.canAdminBilling}
              initial={{
                displayName: c.displayName,
                about: c.about,
                website: c.website,
                city: c.city,
                sizeBand: c.sizeBand,
              }}
            />
          </Card>
          <Card>
            <h2 className="flex items-center gap-sm font-heading text-h3 text-primary">
              <Lock size={18} aria-hidden className="text-text-secondary" /> Private records
            </h2>
            <p className="mb-lg mt-xs text-body-sm text-text-secondary">
              Seen by your team and the MIYO desk only. Never shown to candidates.
            </p>
            <DefList
              items={[
                ['Legal name', c.legalName],
                ['Type of company', ENTITY_LABEL[c.entityType] ?? c.entityType],
                ['Email domain', c.domain],
                ['Country', c.country === 'AE' ? 'UAE' : 'India'],
                ['Billing currency', c.billingCurrency],
                ...((ctx.canAdminBilling
                  ? [
                      ['Billing name', c.billingName || 'Not set'],
                      ['Tax ID', c.taxId || 'Not set'],
                    ]
                  : []) as [string, string][]),
              ]}
            />
            {ctx.canAdminBilling && (
              <LinkButton href="/r/billing" variant="ghost" size="sm" className="-ml-[14px] mt-md">
                Billing details <ChevronRight aria-hidden />
              </LinkButton>
            )}
          </Card>
        </div>
        <aside className="flex min-w-0 flex-col gap-lg" aria-label="Registration and reliability">
          <Card>
            <h2 className="font-heading text-h3 text-primary">Registration status</h2>
            <div className="mt-sm flex flex-wrap items-center gap-sm">
              <StatusChip tone={tone}>{label}</StatusChip>
              <TrustBadge tier={c.trustTier} tooltip={tierTooltip(c.trustTier, vc?.checks ?? [])} />
            </div>
            <p className="mt-md text-body-sm text-on-surface">{explain}</p>
            <p className="tabular mt-sm text-label-sm text-text-secondary">
              Score {c.trustScore} of 100
              {vc ? ` · last checked ${formatDate(vc.submittedAt)}` : ''}
            </p>
            <div className="mt-lg flex flex-wrap gap-sm">
              <LinkButton href="/r/company/verify" variant={vc ? 'secondary' : 'primary'} size="sm">
                {vc ? 'View checks' : 'Start verification'}
              </LinkButton>
              {vc && ctx.canAdminBilling && !['MANUAL_REVIEW', 'PENDING'].includes(vc.status) && (
                <LinkButton href="/r/company/verify?update=1" variant="ghost" size="sm">
                  Update details
                </LinkButton>
              )}
            </div>
          </Card>
          <Card>
            <h2 className="font-heading text-h3 text-primary">48-hour reply reliability</h2>
            <p className="tabular mt-sm text-stat text-primary">
              {c.reliabilityScore === null ? 'New' : `${c.reliabilityScore}%`}
            </p>
            <p className="mt-xs text-body-sm text-on-surface">
              Share of matches where this company replied within 48 hours, last 90 days. Candidates see it.
            </p>
            {c.reliabilityScore === null && (
              <p className="mt-xs text-body-sm text-text-secondary">
                Shown as New until 3 candidates accept your requests.
              </p>
            )}
            <LinkButton href="/r/matches" variant="ghost" size="sm" className="-ml-[14px] mt-sm">
              Matches waiting for a reply <ChevronRight aria-hidden />
            </LinkButton>
          </Card>
        </aside>
      </div>
    </div>
  )
}
