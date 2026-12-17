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
        'inline-flex items-center gap-xs whitespace-nowrap rounded-full bg-surface-container px-[10px] py-[4px] text-label-sm font-semibold text-on-surface',
        className,
      )}
    >
      {children}
    </span>
  )
}

const BAND_CLASS: Record<PayBand, string> = {
  IN_BAND: 'border-success-container bg-success-container text-on-success-container',
  STRETCH: 'border-warning-container bg-warning-container text-on-warning-container',
  OUT_OF_BAND: 'border-danger-container bg-danger-container text-on-danger-container',
}

export function PayBandChip({ band }: { band: PayBand }) {
  return (
    <Chip className={BAND_CLASS[band]}>
      <span data-testid="pay-band-chip">{PAY_BAND_LABEL[band]}</span>
    </Chip>
  )
}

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
      className="inline-flex items-center gap-xs whitespace-nowrap rounded-full bg-success-container px-[10px] py-[4px] text-label-sm font-semibold text-on-success-container"
    >
      {name}
      <Check size={14} strokeWidth={2.2} aria-hidden />
    </span>
  )
}

export function TrustBadge({ tier, tooltip }: { tier: TrustTier | string; tooltip?: string }) {
  if (tier === 'TRUSTED')
    return (
      <span
        title={tooltip}
        className="inline-flex items-center gap-xs rounded-full bg-gold-container px-[10px] py-[4px] text-label-sm font-semibold text-on-gold-container"
      >
        <ShieldCheck size={14} strokeWidth={1.75} aria-hidden />
        Trusted
      </span>
    )
  if (tier === 'VERIFIED')
    return (
      <span
        title={tooltip}
        className="inline-flex items-center gap-xs rounded-full bg-success-container px-[10px] py-[4px] text-label-sm font-semibold text-on-success-container"
      >
        <BadgeCheck size={14} strokeWidth={1.75} aria-hidden />
        Verified
      </span>
    )
  if (tier === 'BASIC')
    return (
      <span
        title={tooltip}
        className="inline-flex items-center rounded-full bg-surface-container px-[10px] py-[4px] text-label-sm font-semibold text-on-surface"
      >
        Basic
      </span>
    )
  return (
    <span className="inline-flex items-center rounded-full bg-warning-container px-[10px] py-[4px] text-label-sm font-semibold text-on-warning-container">
      Not verified
    </span>
  )
}

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'gold'
const DOT: Record<Tone, string> = {
  neutral: 'bg-surface-container text-text-secondary',
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-danger-container text-on-danger-container',
  info: 'bg-info-container text-on-info-container',
  gold: 'bg-gold-container text-on-gold-container',
}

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
      className={cn(
        'inline-flex items-center gap-[6px] whitespace-nowrap rounded-full px-[10px] py-[4px] text-label-sm font-semibold',
        DOT[tone],
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  )
}

export function CountPill({ n }: { n: number }) {
  if (!n) return null
  return (
    <span className="tabular ml-auto inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-brand-gold px-1.5 text-[0.8125rem] font-bold text-on-brand-gold">
      {n}
    </span>
  )
}

export function Overline({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-label-sm font-semibold text-text-secondary', className)}>{children}</p>
}
