import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { ArrowLeft, ChevronRight } from '@/components/icons'
import { notFound } from 'next/navigation'
import { db, people } from '@/server/db'
import { unlockBalance } from '@/server/services/ledger'
import { Card, PageHeader, Section, Stats } from '@/components/ui/Misc'
import { StatusChip, TrustBadge, type Tone } from '@/components/ui/Chips'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { RoleStatus } from '@/components/recruiter/RoleStatus'
import { ActionButton } from '@/components/admin/ActionButton'
import { deskAllows } from '@/lib/desk-roles'
import { formatDate, formatDateTime } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import type { Currency } from '@/lib/types'

export const metadata = { title: 'Company' }

const words = (s: string) => s.toLowerCase().replace(/_/g, ' ')
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const VERIFY_TONE: Record<string, Tone> = {
  VERIFIED: 'success',
  PENDING: 'warning',
  MANUAL_REVIEW: 'warning',
  REJECTED: 'danger',
}
const PAY_TONE: Record<string, Tone> = {
  SUCCEEDED: 'success',
  PENDING: 'warning',
  FAILED: 'danger',
}

export default async function CompanyDetail({ params }: { params: Promise<{ id: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  const me = await pageUser('ADMIN')
  const canWrite = me.workspace !== 'LIVE' || deskAllows(me.staffRole, 'companies', true)
  const { id } = await params
  const c = await db.company.findUnique({
    where: { id },
    include: {
      members: { where: { user: await people() }, include: { user: true } },
      roles: { orderBy: { ref: 'asc' } },
      payments: { orderBy: { createdAt: 'desc' } },
      ledger: { orderBy: { createdAt: 'desc' }, take: 30 },
      verifications: { orderBy: { submittedAt: 'desc' } },
      subscription: { include: { plan: true } },
    },
  })
  if (!c) notFound()
  const bal = await unlockBalance(id)
  const matches = await db.match.count({ where: { companyId: id } })
  const openRoles = c.roles.filter((r) => r.status === 'OPEN').length
  return (
    <div className="flex flex-col gap-xl">
      <Link
        href="/admin/companies"
        className="inline-flex min-h-[44px] w-fit items-center gap-xs text-label-md text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Back to company directory
      </Link>
      <div className="-mt-lg">
        <PageHeader
          title={c.displayName}
          actions={
            <>
              <StatusChip tone={VERIFY_TONE[c.verificationStatus] ?? 'neutral'}>
                {cap(words(c.verificationStatus))}
              </StatusChip>
              <TrustBadge tier={c.trustTier} />
            </>
          }
        >
          <span className="break-words">
            {c.subscription ? `${c.subscription.plan.name} plan` : 'No plan'} · {c.legalName} · {c.domain} ·{' '}
            {c.country === 'AE' ? 'UAE' : 'India'} ·{' '}
            {c.reliabilityScore === null ? 'New on MIYO' : `${c.reliabilityScore}% reliability score`}
          </span>
        </PageHeader>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <Stats
              items={[
                { label: 'Plan unlocks left', value: bal.planLeft },
                { label: 'Purchased unlocks', value: bal.purchased },
                { label: 'Open roles', value: openRoles },
                { label: 'Matches', value: matches },
              ]}
            />
          </Card>

          <Card>
            <Section title="Members" description="People who hire for this company.">
              {c.members.length ? (
                <ul className="divide-y divide-outline">
                  {c.members.map((m) => (
                    <li key={m.id}>
                      <Link
                        href={`/admin/users/${m.userId}`}
                        className="flex min-h-[52px] items-center justify-between gap-md py-sm hover:text-primary"
                      >
                        <span className="min-w-0">
                          <span className="block font-semibold text-on-surface">{m.user.fullName}</span>
                          <span className="text-body-sm text-text-secondary">
                            {cap(words(m.memberRole))} · {m.hasSeat ? 'seat' : 'no seat'}
                          </span>
                        </span>
                        <ChevronRight size={18} className="shrink-0 text-text-secondary" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-md text-text-secondary">No members.</p>
              )}
            </Section>
          </Card>

          <Card>
            <Section title="Roles">
              {c.roles.length ? (
                <ul className="divide-y divide-outline">
                  {c.roles.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-sm py-md">
                      <span className="min-w-0">
                        <span className="block font-semibold text-on-surface">{r.title}</span>
                        <span className="tabular text-body-sm text-text-secondary">{r.ref}</span>
                      </span>
                      <RoleStatus status={r.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-md text-text-secondary">No roles posted.</p>
              )}
            </Section>
          </Card>

          <Section
            title="Payments"
            description={
              me.workspace === 'LIVE'
                ? 'Card and subscription records. Pilot invoices and bank receipts are on Payments.'
                : 'Sample checkout records. No money moved.'
            }
          >
            <Table label="Payments">
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>For</Th>
                  <Th num>Amount</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {c.payments.map((p) => (
                  <Tr key={p.id}>
                    <Td className="whitespace-nowrap">{formatDate(p.createdAt)}</Td>
                    <Td>{cap(words(p.purpose))}</Td>
                    <Td num className="whitespace-nowrap">
                      {formatMoney(p.totalMinor, p.currency as Currency)}
                    </Td>
                    <Td>
                      <StatusChip tone={PAY_TONE[p.status] ?? 'neutral'}>{cap(words(p.status))}</StatusChip>
                    </Td>
                  </Tr>
                ))}
                {!c.payments.length && <TableEmpty cols={4}>No payments.</TableEmpty>}
              </tbody>
            </Table>
          </Section>

          <Card>
            <Section title="Verification history">
              {c.verifications.length ? (
                <ul className="divide-y divide-outline">
                  {c.verifications.map((v) => (
                    <li key={v.id}>
                      <Link
                        href={`/admin/verification/${v.id}`}
                        className="flex min-h-[52px] items-center justify-between gap-md py-sm hover:text-primary"
                      >
                        <span>
                          <span className="block font-semibold text-on-surface">
                            Submitted {formatDate(v.submittedAt)}
                          </span>
                          <span className="text-body-sm text-text-secondary">
                            {cap(words(v.status))} · score <span className="tabular">{v.score}</span>
                          </span>
                        </span>
                        <ChevronRight size={18} className="shrink-0 text-text-secondary" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-md text-text-secondary">Not submitted yet.</p>
              )}
            </Section>
          </Card>

          <Section title="Unlock ledger" description="Last 30 changes to this company's unlock balance.">
            <Table label="Ledger">
              <thead>
                <tr>
                  <Th>When</Th>
                  <Th>Reason</Th>
                  <Th>Period</Th>
                  <Th num>Change</Th>
                  <Th>Note</Th>
                </tr>
              </thead>
              <tbody>
                {c.ledger.map((l) => (
                  <Tr key={l.id}>
                    <Td className="tabular whitespace-nowrap">{formatDateTime(l.createdAt)}</Td>
                    <Td>
                      <span className="block">{cap(words(l.reason))}</span>
                      <span className="text-text-secondary">{words(l.bucket)} bucket</span>
                    </Td>
                    <Td className="tabular whitespace-nowrap">{l.periodKey}</Td>
                    <Td num>{l.delta > 0 ? `+${l.delta}` : l.delta}</Td>
                    <Td className="min-w-[160px]">
                      {l.note && /^[A-Z_]+$/.test(l.note) ? cap(words(l.note)) : (l.note ?? '')}
                    </Td>
                  </Tr>
                ))}
                {!c.ledger.length && <TableEmpty cols={5}>No ledger rows.</TableEmpty>}
              </tbody>
            </Table>
          </Section>
        </div>

        <Card className="lg:sticky lg:top-5">
          <Section title="Audited actions">
            <p className="text-body-sm text-text-secondary">
              Each action asks for a note and is written to the audit log with before and after values.
            </p>
            {canWrite ? (
              <div className="mt-lg flex flex-col gap-md [&>*]:w-full [&_button]:w-full">
                <ActionButton
                  url={`/api/admin/companies/${id}/ledger`}
                  label="Adjust unlocks"
                  noteField="note"
                  noteLabel="Note (required)"
                  extra={[
                    { name: 'delta', label: 'Change (+ or -)', type: 'number', initial: '1' },
                    {
                      name: 'bucket',
                      label: 'Bucket',
                      type: 'select',
                      options: [
                        { value: 'PURCHASED', label: 'Purchased' },
                        { value: 'PLAN', label: 'Plan (this month)' },
                      ],
                    },
                  ]}
                  done="Ledger adjusted."
                />
                <ActionButton
                  url={`/api/admin/companies/${id}/plan`}
                  label="Change plan"
                  noteField="note"
                  noteLabel="Note (required)"
                  extra={[
                    {
                      name: 'planCode',
                      label: 'Plan',
                      type: 'select',
                      options: ['FREE', 'GROWTH', 'TEAM', 'ENTERPRISE'].map((p) => ({
                        value: p,
                        label: p[0] + p.slice(1).toLowerCase(),
                      })),
                    },
                  ]}
                  done="Plan changed at no charge."
                />
                {c.verificationStatus === 'VERIFIED' && (
                  <div className="mt-sm border-t border-outline pt-lg">
                    <p className="mb-sm text-label-sm text-text-secondary">
                      Pauses open roles and refunds pending requests.
                    </p>
                    <ActionButton
                      url={`/api/admin/companies/${id}/revoke`}
                      label="Revoke verification"
                      variant="danger"
                      noteField="reason"
                      noteLabel="Reason"
                      confirmText="Open roles pause, pending requests are withdrawn and their unlocks refunded."
                      done="Verification revoked."
                    />
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-lg text-body-sm text-on-surface">
                Your desk role can read this company but not change it.
              </p>
            )}
          </Section>
        </Card>
      </div>
    </div>
  )
}
