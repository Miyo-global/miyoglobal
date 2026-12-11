import Link from 'next/link'
import { cn } from '@/lib/cn'

export function Table({
  children,
  className,
  label,
}: {
  children: React.ReactNode
  className?: string
  label?: string
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={label ?? 'Table'}
      className={cn('relative overflow-x-auto rounded-md border border-outline bg-surface-card', className)}
    >
      <table className="w-full border-collapse text-left text-body-sm" aria-label={label}>
        {children}
      </table>
    </div>
  )
}

export function Th({
  children,
  num,
  className,
}: {
  children?: React.ReactNode
  num?: boolean
  className?: string
}) {
  return (
    <th
      scope="col"
      className={cn(
        'sticky top-0 whitespace-nowrap border-b border-outline bg-surface-container px-md py-md text-label-sm font-medium text-text-secondary',
        num && 'text-right',
        className,
      )}
    >
      {children}
    </th>
  )
}

export function Td({
  children,
  num,
  className,
  colSpan,
}: {
  children?: React.ReactNode
  num?: boolean
  className?: string
  colSpan?: number
}) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        'border-b border-outline px-md py-md align-middle text-body-sm text-on-surface',
        num && 'text-right font-mono tabular-nums',
        className,
      )}
    >
      {children}
    </td>
  )
}

export function Tr({
  children,
  className,
  testId,
}: {
  children: React.ReactNode
  className?: string
  testId?: string
}) {
  return (
    <tr
      data-testid={testId}
      className={cn('transition-colors duration-state-change hover:bg-surface-container', className)}
    >
      {children}
    </tr>
  )
}

export function TableEmpty({ cols, children }: { cols: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="px-md py-2xl text-center text-body-sm text-text-secondary">
        {children}
      </td>
    </tr>
  )
}

export function Toolbar({ children, count }: { children?: React.ReactNode; count?: string }) {
  return (
    <div className="mb-lg flex flex-wrap items-center gap-sm">
      {children}
      {count && <span className="ml-auto font-mono text-body-sm text-text-secondary">{count}</span>}
    </div>
  )
}

export function FilterChip({
  href,
  active,
  children,
}: {
  href: string
  active?: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'inline-flex min-h-[32px] items-center rounded border px-md py-xs text-label-sm transition-colors duration-state-change',
        active
          ? 'border-primary bg-primary text-on-primary'
          : 'border-outline bg-surface-card text-on-surface hover:bg-surface-container',
      )}
    >
      {children}
    </Link>
  )
}

export function Pagination({
  page,
  total,
  size = 25,
  hrefFor,
}: {
  page: number
  total: number
  size?: number
  hrefFor: (p: number) => string
}) {
  if (total <= size) return null
  const from = (page - 1) * size + 1
  const to = Math.min(total, page * size)
  return (
    <nav className="mt-md flex items-center justify-end gap-md" aria-label="Pagination">
      <span className="font-mono text-body-sm text-text-secondary">
        {from}–{to} of {total}
      </span>
      {page > 1 ? (
        <Link className="text-body-sm text-primary underline" href={hrefFor(page - 1)}>
          Previous
        </Link>
      ) : null}
      {to < total ? (
        <Link className="text-body-sm text-primary underline" href={hrefFor(page + 1)}>
          Next
        </Link>
      ) : null}
    </nav>
  )
}

export function Tabs({
  items,
}: {
  items: { href: string; label: string; active: boolean; count?: number }[]
}) {
  return (
    <nav className="relative mb-lg flex gap-xs overflow-x-auto border-b border-outline" aria-label="Sections">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? 'page' : undefined}
          className={cn(
            '-mb-px flex min-h-[44px] items-center gap-sm whitespace-nowrap border-b-2 px-md text-label-lg',
            t.active
              ? 'border-primary text-primary'
              : 'border-transparent text-text-secondary hover:text-primary',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="font-mono text-text-secondary">{t.count}</span>}
        </Link>
      ))}
    </nav>
  )
}
