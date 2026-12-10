'use client'

import { Chip, SkillBadge, TrustBadge } from '@/components/ui/Chips'
import { CompanyMark } from '@/components/ui/Misc'
import { cn } from '@/lib/cn'
import { EMPLOYMENT_LABEL } from '@/lib/types'
import type { RoleCardView } from '@/lib/views'
import { useSwipe } from './useSwipe'

const MODE: Record<string, string> = { ONSITE: 'onsite', HYBRID: 'hybrid', REMOTE: 'remote' }

/** Candidate deck card (DESIGN_SYSTEM §7.5). Drag left = not for me, right = interested. */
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
        'relative w-full max-w-[420px] rounded-xl border border-stone-200 bg-white p-5',
        top ? 'shadow-3' : 'shadow-1',
        className,
      )}
      style={draggable && top ? style : undefined}
      {...(draggable && top ? bind() : {})}
    >
      {draggable && dx < -20 && (
        <span
          className="pointer-events-none absolute right-5 top-5 rounded-md border-2 border-stone-700 px-3 py-1 font-mono text-label text-stone-700"
          aria-hidden
        >
          NOT FOR ME
        </span>
      )}
      {draggable && dx > 20 && (
        <span
          className="pointer-events-none absolute right-5 top-5 rounded-md border-2 border-navy-900 px-3 py-1 font-mono text-label text-navy-900"
          aria-hidden
        >
          INTERESTED
        </span>
      )}
      <div className="flex items-center gap-3">
        <CompanyMark text={role.company.monogram} />
        <div className="min-w-0">
          <p className="truncate text-body font-semibold text-ink">{role.company.name}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <TrustBadge tier={role.company.tier} tooltip={role.company.tierTooltip} />
            <span
              className="text-body-sm text-stone-600"
              title="Share of matches where this company replied within 48 hours, last 90 days."
            >
              Reliability{' '}
              <span className="font-mono">
                {role.company.reliability === null ? 'New' : `${role.company.reliability}%`}
              </span>
            </span>
          </div>
        </div>
      </div>
      <h2 className="mt-4 font-serif text-h2 text-navy-900">{role.title}</h2>
      <p className="mt-1 text-body-sm text-stone-600">
        <span className="font-mono">{role.ref}</span> · {role.city} ({MODE[role.workMode] ?? role.workMode}) ·{' '}
        {EMPLOYMENT_LABEL[role.employmentType as keyof typeof EMPLOYMENT_LABEL] ?? 'Full-time'}
      </p>
      <p className="mt-3 font-mono text-h3 text-ink">{role.payRange}</p>
      {role.paidInNote && <p className="text-body-sm text-stone-600">{role.paidInNote}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {role.skills.map((s) =>
          s.mine ? (
            <SkillBadge key={s.name} name={s.name} source="You have this skill" />
          ) : (
            <Chip key={s.name}>{s.name}</Chip>
          ),
        )}
        <Chip>Notice up to {role.noticeMaxDays === 0 ? 'immediate' : `${role.noticeMaxDays} days`}</Chip>
      </div>
      <p className="mt-3 line-clamp-2 text-body text-stone-700">{role.summary}</p>
      {role.fit && <p className="mt-2 text-body-sm text-stone-600">{role.fit.why.join(' · ')}</p>}
    </article>
  )
}
