import { CircleCheck, Info, TriangleAlert, CircleX, type LucideIcon } from '@/components/icons'
import { cn } from '@/lib/cn'

export function Card({
  children,
  className,
  as: As = 'section',
  testId,
}: {
  children: React.ReactNode
  className?: string
  as?: 'section' | 'div' | 'article'
  testId?: string
}) {
  return (
    <As
      data-testid={testId}
      className={cn('rounded-md border border-outline bg-surface-card p-lg sm:p-xl', className)}
    >
      {children}
    </As>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-md', className)} aria-hidden />
}

export function SkeletonRows({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-label="Loading" role="status">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-[52px]" />
      ))}
    </div>
  )
}

const BANNER: Record<string, { cls: string; Icon: LucideIcon }> = {
  info: { cls: 'border-info-container bg-info-container text-on-info-container', Icon: Info },
  warning: {
    cls: 'border-warning-container bg-warning-container text-on-warning-container',
    Icon: TriangleAlert,
  },
  danger: { cls: 'border-danger-container bg-danger-container text-on-danger-container', Icon: CircleX },
  success: {
    cls: 'border-success-container bg-success-container text-on-success-container',
    Icon: CircleCheck,
  },
}

export function Banner({
  tone = 'info',
  title,
  children,
  action,
  className,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success'
  title?: string
  children?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  const { cls, Icon } = BANNER[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex gap-md rounded-md border p-lg', cls, className)}
    >
      <Icon size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 text-body-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-1')}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  children,
  action,
  className,
}: {
  icon?: LucideIcon
  children: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-xs rounded-md border border-outline bg-surface-card p-xl text-center',
        className,
      )}
    >
      {Icon && <Icon size={24} strokeWidth={1.75} className="text-text-secondary" aria-hidden />}
      <p className="max-w-prose text-body-sm text-text-secondary">{children}</p>
      {action}
    </div>
  )
}

export function Monogram({
  text,
  size = 40,
  className,
}: {
  text: string
  size?: number
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary font-headline font-semibold text-brand-gold',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }}
    >
      {text}
    </span>
  )
}

export function CompanyMark({ text, size = 40 }: { text: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded border border-outline bg-surface-container font-headline font-semibold text-primary"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {text}
    </span>
  )
}

export function PageHeader({
  title,
  kicker,
  actions,
  children,
}: {
  title: React.ReactNode
  kicker?: string
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <header className="mb-2xl flex flex-wrap items-center justify-between gap-md">
      <div className="min-w-0">
        {kicker && (
          <p className="mb-xs text-label-sm uppercase tracking-wider text-text-secondary">{kicker}</p>
        )}
        <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">{title}</h1>
        {children && <div className="mt-xs text-body-sm text-text-secondary">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-sm">{actions}</div>}
    </header>
  )
}

export function Meter({ value, max = 100, label }: { value: number; max?: number; label: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div
      role="meter"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
      className="h-2 w-full rounded-full bg-surface-container"
    >
      <div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function DefList({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[160px_1fr]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-label-md text-text-secondary">{k}</dt>
          <dd className="text-body-sm text-on-surface">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
