import Link from 'next/link'
import { cn } from '@/lib/cn'

export function Wordmark({
  href = '/',
  light,
  className,
}: {
  href?: string
  light?: boolean
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-baseline gap-1.5 font-serif text-[22px] font-bold tracking-tight',
        light ? 'text-white' : 'text-navy-900',
        className,
      )}
    >
      MIYO
      <span
        className={cn(
          'font-sans text-label font-medium uppercase tracking-[0.08em]',
          light ? 'text-gold-300' : 'text-stone-600',
        )}
      >
        beta
      </span>
    </Link>
  )
}
