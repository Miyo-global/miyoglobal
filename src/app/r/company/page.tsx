import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { recruiterContext, tierTooltip } from '@/server/services/company'
import { currentCase } from '@/server/services/verification'
import { json } from '@/server/db'
import { Card, CompanyMark, PageHeader } from '@/components/ui/Misc'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { CompanyBanner } from '@/components/recruiter/CompanyBanner'
import { formatDate } from '@/lib/dates'
import { ENTITY_LABEL } from '@/lib/verification-rules'
import { CompanyForm } from './CompanyForm'

export const metadata = { title: 'Company' }

const STATUS: Record<string, [string, 'success' | 'warning' | 'danger' | 'info' | 'neutral']> = {
  VERIFIED: ['Verified', 'success'],
  MANUAL_REVIEW: ['In manual review', 'warning'],
  PENDING: ['Checking', 'info'],
  REJECTED: ['Not approved', 'danger'],
  UNVERIFIED: ['Not verified', 'neutral'],
}

export default async function CompanyPage() {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const c = ctx.company
  const vc = await currentCase(c.id)
  const [label, tone] = STATUS[c.verificationStatus] ?? STATUS.UNVERIFIED
  return (
    <div className="space-y-6">
      <PageHeader title={c.displayName} kicker="Company" />
      <CompanyBanner
        status={c.verificationStatus}
        flags={json<string[]>(vc?.redFlags, [])}
        infoRequest={vc?.status === 'INFO_REQUESTED' ? vc.infoRequest : null}
        adminNote={vc?.adminNote}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <div className="mb-4 flex items-center gap-3">
            <CompanyMark text={c.logoMonogram} size={48} />
            <div>
              <p className="text-body-md font-semibold text-on-surface">{c.legalName}</p>
              <p className="text-body-sm text-text-secondary">
                {ENTITY_LABEL[c.entityType] ?? c.entityType} · {c.city} ·{' '}
                <span className="font-mono">{c.domain}</span>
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
        <div className="space-y-4">
          <Card>
            <h2 className="text-title-md text-on-surface">Verification</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusChip tone={tone}>{label}</StatusChip>
              <TrustBadge tier={c.trustTier} tooltip={tierTooltip(c.trustTier, vc?.checks ?? [])} />
            </div>
            <p className="mt-3 text-body-sm text-on-surface">
              Score <span className="font-mono">{c.trustScore}</span> of 100
              {vc ? ` · last checked ${formatDate(vc.submittedAt)}` : ''}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <LinkButton href="/r/company/verify" variant="secondary" size="sm">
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
            <h2 className="text-title-md text-on-surface">Reliability</h2>
            <p className="mt-2 font-mono text-mono-lg text-on-surface">
              {c.reliabilityScore === null ? 'New' : `${c.reliabilityScore}%`}
            </p>
            <p className="mt-1 text-body-sm text-on-surface">
              Share of matches where this company replied within 48 hours, last 90 days.
            </p>
            {c.reliabilityScore === null && (
              <p className="mt-1 text-body-sm text-text-secondary">
                Shown as New until 3 candidates accept your requests.
              </p>
            )}
            <p className="mt-2 text-body-sm">
              <Link href="/r/matches" className="text-primary underline">
                See matches waiting for a reply
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
