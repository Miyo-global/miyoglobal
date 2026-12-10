import { BadgeCheck, Check, ShieldCheck } from '@/components/icons'
import { cn } from '@/lib/cn'
import { PAY_BAND_LABEL, type PayBand, type TrustTier } from '@/lib/types'

export function Chip({
  children,
  className,
  title,
}: {
  children: React.ReactNode
  className?: string
  title?: string
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-sm border border-stone-300 bg-white px-2 text-label text-stone-700',
        className,
      )}
    >
      {children}
    </span>
  )
}

const BAND_CLASS: Record<PayBand, string> = {
  IN_BAND: 'border-success-border bg-success-bg text-success',
  STRETCH: 'border-warning-border bg-warning-bg text-warning',
  OUT_OF_BAND: 'border-danger-border bg-danger-bg text-danger',
}

export function PayBandChip({ band }: { band: PayBand }) {
  return (
    <Chip className={BAND_CLASS[band]}>
      <span data-testid="pay-band-chip">{PAY_BAND_LABEL[band]}</span>
    </Chip>
  )
}

/** Verified skill: gold-100 background, gold-700 text, gold-300 border. Source goes in the tooltip. */
export function SkillBadge({
  name,
  source,
  verified = true,
}: {
  name: string
  source?: string
  verified?: boolean
}) {
  if (!verified) return <Chip>{name}</Chip>
  return (
    <span
      title={source}
      aria-label={source ? `${name} verified. ${source}` : `${name} verified`}
      className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-sm border border-gold-300 bg-gold-100 px-2 text-label text-ink"
    >
      {name}
      <Check size={16} strokeWidth={1.5} className="text-gold-700" aria-hidden />
    </span>
  )
}

export function TrustBadge({ tier, tooltip }: { tier: TrustTier | string; tooltip?: string }) {
  if (tier === 'TRUSTED')
    return (
      <span
        title={tooltip}
        className="inline-flex h-6 items-center gap-1 rounded-sm bg-gold-500 px-2 text-label text-navy-900"
      >
        <ShieldCheck size={16} strokeWidth={1.5} aria-hidden />
        Trusted
      </span>
    )
  if (tier === 'VERIFIED')
    return (
      <span
        title={tooltip}
        className="inline-flex h-6 items-center gap-1 rounded-sm bg-navy-900 px-2 text-label text-white"
      >
        <BadgeCheck size={16} strokeWidth={1.5} aria-hidden />
        Verified
      </span>
    )
  if (tier === 'BASIC')
    return (
      <span
        title={tooltip}
        className="inline-flex h-6 items-center rounded-sm border border-stone-400 px-2 text-label text-stone-700"
      >
        Basic
      </span>
    )
  return (
    <span className="inline-flex h-6 items-center rounded-sm border border-stone-300 px-2 text-label text-stone-600">
      Not verified
    </span>
  )
}

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'gold'
const DOT: Record<Tone, string> = {
  neutral: 'bg-stone-400',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  gold: 'bg-gold-500',
}

/** Neutral outline with a 6 px status dot (DESIGN_SYSTEM §7.3). */
export function StatusChip({
  tone = 'neutral',
  children,
  testId,
}: {
  tone?: Tone
  children: React.ReactNode
  testId?: string
}) {
  return (
    <span
      data-testid={testId}
      className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-sm border border-stone-300 bg-white px-2 text-label text-stone-800"
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', DOT[tone])} aria-hidden />
      {children}
    </span>
  )
}

export function CountPill({ n }: { n: number }) {
  if (!n) return null
  return (
    <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-navy-900 px-1.5 font-mono text-[12px] text-white">
      {n}
    </span>
  )
}

export function Overline({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-overline uppercase text-stone-600', className)}>{children}</p>
}
