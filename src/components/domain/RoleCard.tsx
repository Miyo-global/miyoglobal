'use client'

import { Chip, SkillBadge, TrustBadge } from '@/components/ui/Chips'
import { CompanyMark } from '@/components/ui/Misc'
import { cn } from '@/lib/cn'
import { EMPLOYMENT_LABEL } from '@/lib/types'
import type { RoleCardView } from '@/lib/views'
import { SwipeStamp } from './SwipeCard'
import { useSwipe } from './useSwipe'

const MODE: Record<string, string> = { ONSITE: 'onsite', HYBRID: 'hybrid', REMOTE: 'remote' }

export function RoleCard({
  role,
  onLeft,
  onRight,
  top = true,
  draggable = false,
  className,
}: {
  role: RoleCardView
  onLeft?: () => void
  onRight?: () => void
  top?: boolean
  draggable?: boolean
  className?: string
}) {
  const { bind, style, dx } = useSwipe(onLeft ?? (() => {}), onRight ?? (() => {}), draggable && top)
  return (
    <article
      data-testid="role-card"
      aria-label={`${role.title} at ${role.company.name}`}
      className={cn(
        'relative w-full max-w-[420px] rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]',
        draggable && 'cursor-grab shadow-deck active:cursor-grabbing',
        className,
      )}
      style={draggable && top ? style : undefined}
      {...(draggable && top ? bind() : {})}
    >
      <SwipeStamp dx={draggable ? dx : 0} left="Not for me" right="Interested" />
      <div className="flex items-center gap-md">
        <CompanyMark text={role.company.monogram} size={44} />
        <div className="min-w-0">
          <p className="truncate text-body-md font-semibold text-on-surface">{role.company.name}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-sm">
            <TrustBadge tier={role.company.tier} tooltip={role.company.tierTooltip} />
            <span
              className="text-body-sm text-text-secondary"
              title="Share of matches where this company replied within 48 hours, last 90 days."
            >
              Reliability{' '}
              <span className="tabular">
                {role.company.reliability === null ? 'New' : `${role.company.reliability}%`}
              </span>
            </span>
          </div>
        </div>
      </div>
      <h2 className="mt-lg font-heading text-h2 text-primary">{role.title}</h2>
      <p className="tabular mt-xs text-label-sm text-text-secondary">{role.ref}</p>
      <dl className="mt-lg grid grid-cols-2 gap-x-lg gap-y-md border-y border-outline py-md">
        <div className="col-span-2">
          <dt className="text-label-sm text-text-secondary">Pay</dt>
          <dd className="tabular font-heading text-title-lg text-primary">{role.payRange}</dd>
          {role.paidInNote && <dd className="text-body-sm text-text-secondary">{role.paidInNote}</dd>}
        </div>
        <div className="min-w-0">
          <dt className="text-label-sm text-text-secondary">Location</dt>
          <dd className="text-body-sm font-semibold text-on-surface">
            {role.city} ({MODE[role.workMode] ?? role.workMode})
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-label-sm text-text-secondary">Type and notice</dt>
          <dd className="text-body-sm font-semibold text-on-surface">
            {EMPLOYMENT_LABEL[role.employmentType as keyof typeof EMPLOYMENT_LABEL] ?? 'Full-time'} · up to{' '}
            {role.noticeMaxDays === 0 ? 'immediate' : `${role.noticeMaxDays} days`}
          </dd>
        </div>
      </dl>
      {role.mustHaves.length > 0 && (
        <div className="mt-md">
          <p className="text-label-sm text-text-secondary">Must-haves</p>
          <ul className="mt-xs space-y-xs text-body-sm text-on-surface">
            {role.mustHaves.slice(0, 3).map((m) => (
              <li key={m} className="flex gap-sm">
                <span className="mt-[8px] size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                {m}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-md flex flex-wrap gap-xs">
        {role.skills.map((s) =>
          s.mine ? (
            <SkillBadge key={s.name} name={s.name} source="You have this skill" />
          ) : (
            <Chip key={s.name}>{s.name}</Chip>
          ),
        )}
      </div>
      <p className="mt-md line-clamp-2 text-body-sm text-on-surface">{role.summary}</p>
      {role.fit && <p className="mt-sm text-body-sm text-text-secondary">{role.fit.why.join(' · ')}</p>}
    </article>
  )
}
