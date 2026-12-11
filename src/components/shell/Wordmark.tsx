import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import logo from '../../../public/brand/miyo-logo.png'

/** The MIYO logo tile used across the Stitch screens. */
export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src={logo}
      alt="MIYO Global"
      priority
      className={cn('h-8 w-auto rounded-sm', className)}
      sizes="64px"
    />
  )
}

export function Wordmark({
  href = '/',
  light,
  className,
  title = 'MIYO Global',
  subtitle,
  showText = true,
}: {
  href?: string
  light?: boolean
  className?: string
  title?: string
  subtitle?: React.ReactNode
  showText?: boolean
}) {
  return (
    <Link href={href} className={cn('inline-flex items-center gap-sm', className)}>
      <Logo />
      {showText && (
        <span className="flex flex-col">
          <span className={cn('font-headline text-title-md', light ? 'text-on-primary' : 'text-primary')}>
            {title}
          </span>
          {subtitle && <span className="text-label-sm text-brand-gold">{subtitle}</span>}
        </span>
      )}
    </Link>
  )
}
