import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { recruiterContext, tierTooltip } from '@/server/services/company'
import { currentCase } from '@/server/services/verification'
import { json } from '@/server/db'
import { Card, CompanyMark } from '@/components/ui/Misc'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { CompanyBanner } from '@/components/recruiter/CompanyBanner'
import { formatDate } from '@/lib/dates'
import { ENTITY_LABEL } from '@/lib/verification-rules'
import { CompanyForm } from './CompanyForm'

export const metadata = { title: 'Company' }

const STATUS: Record<string, [string, 'success' | 'warning' | 'danger' | 'info' | 'neutral']> = {
  VERIFIED: ['Approved', 'success'],
  MANUAL_REVIEW: ['Under review', 'warning'],
  PENDING: ['Submitted', 'info'],
  REJECTED: ['Rejected', 'danger'],
  SUSPENDED: ['Suspended', 'danger'],
  UNVERIFIED: ['Draft: not submitted', 'neutral'],
}

export default async function CompanyPage() {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const c = ctx.company
  const vc = await currentCase(c.id)
  const [label, tone] = STATUS[c.verificationStatus] ?? STATUS.UNVERIFIED
  return (
    <div className="flex flex-col gap-xl">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
            {c.displayName}
          </h1>
          <p className="text-body-sm text-text-secondary">
            {c.domain} · {c.city}, {c.country === 'AE' ? 'UAE' : 'India'} · {c.sizeBand} employees
          </p>
        </div>
        <span className="rounded-sm border border-brand-gold bg-gold-container px-md py-xs text-label-md text-on-gold-container">
          {label}
          {c.reliabilityScore !== null && ` · ${c.reliabilityScore}% Reliability`}
        </span>
      </header>
      <CompanyBanner
        status={c.verificationStatus}
        flags={json<string[]>(vc?.redFlags, [])}
        infoRequest={vc?.status === 'INFO_REQUESTED' ? vc.infoRequest : null}
        adminNote={vc?.adminNote}
      />
      <div className="grid gap-xl lg:grid-cols-[1fr_360px]">
        <Card>
          <h2 className="mb-md text-title-md text-primary">About the company</h2>
          <div className="mb-lg flex items-center gap-md">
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
        <div className="flex flex-col gap-lg">
          <Card>
            <h2 className="text-title-md text-primary">Verification &amp; trust history</h2>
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
            <h2 className="text-title-md text-primary">90-day 48h reply reliability</h2>
            <p className="mt-sm font-mono text-mono-lg text-primary">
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
