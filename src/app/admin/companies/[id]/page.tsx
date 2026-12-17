import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { ArrowLeft } from '@/components/icons'
import { notFound } from 'next/navigation'
import { db, people } from '@/server/db'
import { unlockBalance } from '@/server/services/ledger'
import { Card, DefList } from '@/components/ui/Misc'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDate, formatDateTime } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import type { Currency } from '@/lib/types'

export const metadata = { title: 'Company' }

export default async function CompanyDetail({ params }: { params: Promise<{ id: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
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
  return (
    <div className="flex flex-col gap-xl">
      <Link
        href="/admin/companies"
        className="inline-flex items-center gap-xs text-label-md text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Back to company directory
      </Link>
      <header className="flex flex-col justify-between gap-md md:flex-row md:items-start">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">{c.displayName}</h1>
          <p className="mt-xs text-body-sm text-text-secondary">
            {c.country === 'AE' ? 'UAE' : 'India'} ·{' '}
            {c.reliabilityScore === null ? 'New on MIYO' : `${c.reliabilityScore}% reliability score`}
          </p>
        </div>
        <TrustBadge tier={c.trustTier} />
      </header>
      <Card>
        <DefList
          items={[
            ['Legal name', c.legalName],
            [
              'Domain',
              <span key="d" className="font-mono">
                {c.domain}
              </span>,
            ],
            ['Status', c.verificationStatus.toLowerCase().replace('_', ' ')],
            ['Plan', c.subscription?.plan.name ?? '-'],
            [
              'Unlocks',
              <span key="u" className="font-mono">
                {bal.planLeft} plan · {bal.purchased} purchased
              </span>,
            ],
            ['Reliability', c.reliabilityScore === null ? 'New' : `${c.reliabilityScore}%`],
            ['Matches', String(matches)],
          ]}
        />
        <div className="mt-4 flex flex-wrap gap-2">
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
            <ActionButton
              url={`/api/admin/companies/${id}/revoke`}
              label="Revoke verification"
              variant="danger"
              noteField="reason"
              noteLabel="Reason"
              confirmText="Open roles pause, pending requests are withdrawn and their unlocks refunded."
              done="Verification revoked."
            />
          )}
        </div>
      </Card>
      <Card>
        <h2 className="font-headline text-title-lg text-primary">Members</h2>
        <ul className="mt-2 space-y-1 text-body-sm">
          {c.members.map((m) => (
            <li key={m.id}>
              {m.user.fullName} · {m.memberRole.toLowerCase().replace('_', ' ')} ·{' '}
              {m.hasSeat ? 'seat' : 'no seat'}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="font-headline text-title-lg text-primary">Verification history</h2>
        <ul className="mt-2 space-y-1 text-body-sm">
          {c.verifications.map((v) => (
            <li key={v.id}>
              <Link className="text-primary underline" href={`/admin/verification/${v.id}`}>
                {formatDate(v.submittedAt)}
              </Link>{' '}
              · {v.status.toLowerCase().replace('_', ' ')} · score{' '}
              <span className="font-mono">{v.score}</span>
            </li>
          ))}
          {!c.verifications.length && <li className="text-on-surface">Not submitted yet.</li>}
        </ul>
      </Card>
      <section>
        <h2 className="mb-md font-headline text-title-lg text-primary">Unlock ledger</h2>
        <Table label="Ledger">
          <thead>
            <tr>
              <Th>When</Th>
              <Th>Reason</Th>
              <Th>Bucket</Th>
              <Th>Period</Th>
              <Th num>Change</Th>
              <Th>Note</Th>
            </tr>
          </thead>
          <tbody>
            {c.ledger.map((l) => (
              <Tr key={l.id}>
                <Td className="font-mono">{formatDateTime(l.createdAt)}</Td>
                <Td>{l.reason.toLowerCase().replace(/_/g, ' ')}</Td>
                <Td>{l.bucket.toLowerCase()}</Td>
                <Td className="font-mono">{l.periodKey}</Td>
                <Td num>{l.delta > 0 ? `+${l.delta}` : l.delta}</Td>
                <Td>{l.note ?? ''}</Td>
              </Tr>
            ))}
            {!c.ledger.length && <TableEmpty cols={6}>No ledger rows.</TableEmpty>}
          </tbody>
        </Table>
      </section>
      <section>
        <h2 className="mb-md font-headline text-title-lg text-primary">Roles and payments</h2>
        <ul className="mb-3 space-y-1 text-body-sm">
          {c.roles.map((r) => (
            <li key={r.id}>
              <span className="font-mono">{r.ref}</span> {r.title} ·{' '}
              <StatusChip>{r.status.toLowerCase()}</StatusChip>
            </li>
          ))}
        </ul>
        <ul className="space-y-1 text-body-sm">
          {c.payments.map((p) => (
            <li key={p.id}>
              {formatDate(p.createdAt)} · {p.purpose.toLowerCase().replace('_', ' ')} ·{' '}
              <span className="font-mono">{formatMoney(p.totalMinor, p.currency as Currency)}</span> ·{' '}
              {p.status.toLowerCase()}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
