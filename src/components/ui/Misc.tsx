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
      className={cn('rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]', className)}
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
        <Skeleton key={i} className="h-[56px] rounded-lg" />
      ))}
    </div>
  )
}

const BANNER: Record<string, { cls: string; Icon: LucideIcon }> = {
  info: { cls: 'border-info-border/60 bg-info-container text-on-info-container', Icon: Info },
  warning: {
    cls: 'border-warning-border/70 bg-warning-container text-on-warning-container',
    Icon: TriangleAlert,
  },
  danger: { cls: 'border-danger-border/70 bg-danger-container text-on-danger-container', Icon: CircleX },
  success: {
    cls: 'border-success-border/70 bg-success-container text-on-success-container',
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
      className={cn(
        'flex flex-wrap items-start gap-x-md gap-y-sm rounded-lg border px-lg py-[14px] sm:flex-nowrap',
        cls,
        className,
      )}
    >
      <Icon size={20} strokeWidth={1.8} className="mt-[1px] shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 text-body-sm">
        {title && <p className="font-heading font-bold">{title}</p>}
        {children && <div className={cn(title && 'mt-1')}>{children}</div>}
      </div>
      {action && <div className="w-full shrink-0 self-center pl-8 sm:w-auto sm:pl-0">{action}</div>}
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
        'flex flex-col items-center gap-md rounded-xl border border-dashed border-outline-strong bg-surface-card px-xl py-2xl text-center',
        className,
      )}
    >
      {Icon && (
        <span className="grid size-11 place-items-center rounded-[14px] border border-outline bg-surface text-text-secondary">
          <Icon size={22} strokeWidth={1.8} aria-hidden />
        </span>
      )}
      <p className="max-w-[46ch] text-body-md text-text-secondary">{children}</p>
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
        'inline-flex shrink-0 items-center justify-center rounded-full bg-info-container font-heading font-bold text-primary',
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
      className="inline-flex shrink-0 items-center justify-center rounded-[12px] border border-outline bg-surface-card font-heading font-extrabold text-primary"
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
    <header className="mb-xl flex flex-wrap items-end justify-between gap-x-xl gap-y-lg sm:mb-2xl">
      <div className="min-w-0 max-w-3xl">
        {kicker && (
          <p className="mb-sm flex items-center gap-sm text-label-md text-text-secondary">
            <span className="size-2 rounded-full bg-brand-gold" aria-hidden />
            {kicker}
          </p>
        )}
        <h1 className="font-heading text-h1 text-primary">{title}</h1>
        {children && <div className="mt-sm text-body-md text-text-secondary">{children}</div>}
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
      className="h-2 w-full overflow-hidden rounded-full bg-surface-container"
    >
      <div
        className="h-2 rounded-full bg-primary transition-[width] duration-slow ease-standard"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function DefList({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-outline">
      {items.map(([k, v]) => (
        <div
          key={k}
          className="grid gap-x-xl gap-y-xs py-md first:pt-0 last:pb-0 sm:grid-cols-[minmax(140px,180px)_1fr]"
        >
          <dt className="text-label-sm text-text-secondary">{k}</dt>
          <dd className="min-w-0 break-words text-body-md text-on-surface">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A titled region inside a page: section heading, optional description and actions, then content. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  id,
  testId,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  children?: React.ReactNode
  className?: string
  id?: string
  testId?: string
}) {
  return (
    <section id={id} data-testid={testId} className={cn('min-w-0', className)}>
      <div className="mb-md flex flex-wrap items-end justify-between gap-x-lg gap-y-sm">
        <div className="min-w-0">
          <h2 className="font-heading text-h2 text-primary">{title}</h2>
          {description && <p className="mt-xs text-body-sm text-text-secondary">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-sm">{actions}</div>}
      </div>
      {children}
    </section>
  )
}

/** Figures in a row, divided by rules. Use for real counts only, never placeholders. */
export function Stats({
  items,
  className,
}: {
  items: { label: string; value: React.ReactNode; testId?: string }[]
  className?: string
}) {
  return (
    <dl
      className={cn(
        'grid grid-cols-2 gap-y-lg sm:flex sm:flex-wrap sm:gap-0 sm:divide-x sm:divide-outline',
        className,
      )}
    >
      {items.map((it) => (
        <div key={it.label} className="min-w-0 sm:px-xl sm:first:pl-0">
          <dd className="tabular text-stat text-primary" data-testid={it.testId}>
            {it.value}
          </dd>
          <dt className="mt-xs text-label-sm text-text-secondary">{it.label}</dt>
        </div>
      ))}
    </dl>
  )
}

/** A list of rows divided by rules, inside a panel. */
export function RowList({
  children,
  className,
  label,
}: {
  children: React.ReactNode
  className?: string
  label?: string
}) {
  return (
    <ul
      aria-label={label}
      className={cn('divide-y divide-outline rounded-xl border border-outline bg-surface-card', className)}
    >
      {children}
    </ul>
  )
}
