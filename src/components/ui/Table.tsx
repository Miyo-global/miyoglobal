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
      className={cn('relative overflow-x-auto rounded-lg border border-stone-200 bg-white', className)}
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
        'sticky top-0 h-10 whitespace-nowrap border-b border-stone-200 bg-white px-4 text-label font-medium text-stone-600',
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
        'h-[52px] border-b border-stone-200 px-4 align-middle text-stone-800',
        num && 'text-right font-mono tabular',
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
    <tr data-testid={testId} className={cn('transition-colors duration-fast hover:bg-stone-100', className)}>
      {children}
    </tr>
  )
}

export function TableEmpty({ cols, children }: { cols: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-10 text-center text-body text-stone-700">
        {children}
      </td>
    </tr>
  )
}

export function Toolbar({ children, count }: { children?: React.ReactNode; count?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      {children}
      {count && <span className="ml-auto font-mono text-body-sm text-stone-600">{count}</span>}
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
        'inline-flex h-8 items-center rounded-sm border px-3 text-label transition-colors duration-fast',
        active
          ? 'border-navy-900 bg-navy-900 text-white'
          : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-100',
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
    <nav className="mt-3 flex items-center justify-end gap-3" aria-label="Pagination">
      <span className="font-mono text-body-sm text-stone-600">
        {from}–{to} of {total}
      </span>
      {page > 1 ? (
        <Link className="text-body-sm text-navy-600 underline" href={hrefFor(page - 1)}>
          Previous
        </Link>
      ) : null}
      {to < total ? (
        <Link className="text-body-sm text-navy-600 underline" href={hrefFor(page + 1)}>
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
    <nav className="relative mb-4 flex gap-1 overflow-x-auto border-b border-stone-200" aria-label="Sections">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? 'page' : undefined}
          className={cn(
            '-mb-px flex h-11 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-body-sm font-medium',
            t.active
              ? 'border-navy-900 text-navy-900'
              : 'border-transparent text-stone-600 hover:text-navy-900',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="font-mono text-stone-600">{t.count}</span>}
        </Link>
      ))}
    </nav>
  )
}
