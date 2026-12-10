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
      className={cn('rounded-lg border border-stone-200 bg-white p-4 sm:p-6', className)}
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
  info: { cls: 'border-info-border bg-info-bg text-info', Icon: Info },
  warning: { cls: 'border-warning-border bg-warning-bg text-warning', Icon: TriangleAlert },
  danger: { cls: 'border-danger-border bg-danger-bg text-danger', Icon: CircleX },
  success: { cls: 'border-success-border bg-success-bg text-success', Icon: CircleCheck },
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
      className={cn('flex gap-3 rounded-lg border p-4', cls, className)}
    >
      <Icon size={20} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 text-body-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-1', 'text-stone-800')}>{children}</div>}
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
    <div className={cn('flex flex-col items-center gap-3 px-4 py-10 text-center', className)}>
      {Icon && <Icon size={32} strokeWidth={1.5} className="text-stone-400" aria-hidden />}
      <p className="max-w-prose text-body text-stone-700">{children}</p>
      {action}
    </div>
  )
}

/** Navy square with the first initial in Serif gold-300 (DESIGN_SYSTEM §6). */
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
        'inline-flex shrink-0 items-center justify-center rounded-md bg-navy-900 font-serif font-semibold text-gold-300',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }}
    >
      {text}
    </span>
  )
}

/** Company monogram: two letters, navy on white. */
export function CompanyMark({ text, size = 40 }: { text: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-md border border-stone-200 bg-white font-serif font-semibold text-navy-900"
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
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {kicker && <p className="mb-1 text-overline uppercase text-stone-600">{kicker}</p>}
        <h1 className="font-serif text-h1-m text-navy-900 sm:text-h1">{title}</h1>
        {children && <div className="mt-2 text-body-sm text-stone-600">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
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
      className="h-2 w-full rounded-full bg-stone-200"
    >
      <div className="h-2 rounded-full bg-navy-900" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function DefList({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[160px_1fr]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-body-sm text-stone-600">{k}</dt>
          <dd className="text-body text-stone-800">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
