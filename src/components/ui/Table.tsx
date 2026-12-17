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
      className={cn('relative overflow-x-auto rounded-xl border border-outline bg-surface-card', className)}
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
        'sticky top-0 whitespace-nowrap border-b border-outline bg-surface-card px-lg py-[13px] text-label-sm font-semibold text-text-secondary',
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
        'border-b border-outline px-lg py-[15px] align-middle text-body-sm text-on-surface [tr:last-child>&]:border-b-0',
        num && 'tabular text-right',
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
    <tr data-testid={testId} className={cn('transition-colors duration-fast hover:bg-surface', className)}>
      {children}
    </tr>
  )
}

export function TableEmpty({ cols, children }: { cols: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="px-lg py-3xl text-center text-body-md text-text-secondary">
        {children}
      </td>
    </tr>
  )
}

export function Toolbar({ children, count }: { children?: React.ReactNode; count?: string }) {
  return (
    <div className="mb-lg flex flex-wrap items-center gap-sm">
      {children}
      {count && <span className="tabular ml-auto text-label-sm text-text-secondary">{count}</span>}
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
        'inline-flex min-h-[40px] items-center rounded-full border px-[14px] text-label-sm font-semibold transition-colors duration-fast',
        active
          ? 'border-primary bg-primary text-on-primary'
          : 'border-outline-strong bg-surface-card text-on-surface hover:border-field hover:bg-surface',
      )}
    >
      {children}
    </Link>
  )
}

const PAGE_LINK =
  'inline-flex min-h-[40px] items-center rounded-[10px] border border-outline-strong bg-surface-card px-[14px] text-label-sm font-semibold text-primary hover:bg-surface'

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
      <span className="tabular text-label-sm text-text-secondary">
        {from}–{to} of {total}
      </span>
      {page > 1 ? (
        <Link className={PAGE_LINK} href={hrefFor(page - 1)}>
          Previous
        </Link>
      ) : null}
      {to < total ? (
        <Link className={PAGE_LINK} href={hrefFor(page + 1)}>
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
    <nav className="relative mb-xl flex gap-lg overflow-x-auto border-b border-outline" aria-label="Sections">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? 'page' : undefined}
          className={cn(
            '-mb-px flex min-h-[46px] items-center gap-sm whitespace-nowrap border-b-2 px-xs text-label-md transition-colors duration-fast',
            t.active
              ? 'border-primary text-primary'
              : 'border-transparent text-text-secondary hover:border-outline-strong hover:text-primary',
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className="tabular rounded-full bg-surface-container px-sm text-label-sm text-text-secondary">
              {t.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  )
}
