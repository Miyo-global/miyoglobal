import { notFound } from 'next/navigation'
import { resolveShare } from '@/server/services/share'
import { ProfileView } from '@/components/domain/ProfileView'
import { Clock, EyeOff, Lock, ShieldOff } from '@/components/icons'
import { StatusChip } from '@/components/ui/Chips'
import { formatDate } from '@/lib/dates'
import { now } from '@/server/clock'
import { ShareFrame, ShareState } from './ShareFrame'

export const metadata = { title: 'Shared candidate', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const HIDDEN = ['Surname', 'Email and phone', 'Employer names', 'Résumé']

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const r = await resolveShare(token)
  if (r.state === 'missing') notFound()
  if (r.state !== 'ok')
    return (
      <ShareFrame>
        <ShareState
          icon={r.state === 'expired' ? Clock : ShieldOff}
          tone={r.state === 'expired' ? 'warning' : 'danger'}
          title={
            r.state === 'expired'
              ? 'This share link has expired'
              : r.state === 'revoked'
                ? 'This share link was revoked'
                : 'This profile is no longer shared'
          }
        >
          {r.state === 'expired'
            ? `This link expired on ${r.date}. Ask ${r.by} for a new one.`
            : r.state === 'revoked'
              ? `This link was turned off on ${r.date}. Ask ${r.by} for a new one.`
              : 'This candidate is no longer visible.'}
        </ShareState>
      </ShareFrame>
    )
  return (
    <ShareFrame>
      <div className="flex flex-col gap-lg">
        <aside className="grid gap-lg md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
            <div className="flex flex-wrap items-center gap-sm">
              <StatusChip tone="info">
                <Lock size={14} aria-hidden /> Blind share link
              </StatusChip>
              <StatusChip tone="warning">Expires {r.expires}</StatusChip>
            </div>
            <p className="mt-md text-body-md text-on-surface">
              Shared by {r.by}, {r.company} for {r.role.title} ({r.role.ref}).
            </p>
            <p className="mt-sm text-body-sm text-text-secondary">
              Personal contact details are concealed. Talk to {r.by} about next steps; this page cannot send
              anything to the candidate.
            </p>
          </div>
          <div className="rounded-xl border border-outline bg-surface p-5 sm:p-[26px]">
            <p className="flex items-center gap-sm font-heading text-title-md text-primary">
              <EyeOff size={18} aria-hidden /> Protected until they agree
            </p>
            <ul className="mt-sm flex flex-col gap-xs text-body-sm text-text-secondary">
              {HIDDEN.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
        </aside>
        <div className="min-w-0 rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
          <ProfileView
            v={r.card}
            fit={r.card.fit}
            watermark={`Viewed by ${r.company} · ${formatDate(await now())}`}
          />
        </div>
      </div>
    </ShareFrame>
  )
}
