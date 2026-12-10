import Link from 'next/link'
import { forwardRef } from 'react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'danger-solid'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-navy-900 text-white hover:bg-navy-800 border border-navy-900',
  accent: 'bg-gold-500 text-navy-900 hover:bg-gold-600 border border-gold-500 hover:border-gold-600',
  secondary: 'bg-white text-navy-900 border border-stone-300 hover:bg-stone-100',
  ghost: 'bg-transparent text-navy-900 border border-transparent hover:bg-stone-100',
  danger: 'bg-white text-danger border border-danger-border hover:bg-danger-bg',
  'danger-solid': 'bg-danger text-white border border-danger hover:opacity-90',
}
const SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-body-sm',
  md: 'h-10 px-4 text-body-sm',
  lg: 'h-12 px-5 text-body',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra?: string) {
  return cn(
    'inline-flex select-none items-center justify-center gap-2 rounded-md font-medium transition-colors duration-fast ease-standard',
    'disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40',
    VARIANT[variant],
    SIZE[size],
    extra,
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('spinner h-4 w-4', className)} viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M14.5 8A6.5 6.5 0 0 0 8 1.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  /** Shown as a tooltip and to screen readers when the button is disabled. */
  disabledReason?: string | null
  full?: boolean
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', size = 'md', loading, disabledReason, full, className, children, disabled, ...rest },
  ref,
) {
  const isDisabled = disabled || loading || !!disabledReason
  const btn = (
    <button
      ref={ref}
      className={buttonClass(variant, size, cn(full && 'w-full', 'relative', className))}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <>
          <span className="invisible inline-flex items-center gap-2" aria-hidden>
            {children}
          </span>
          <span className="absolute inset-0 flex items-center justify-center">
            <Spinner />
          </span>
          <span className="sr-only">{typeof children === 'string' ? children : 'Working'}</span>
        </>
      ) : (
        children
      )}
    </button>
  )
  if (!disabledReason) return btn
  return (
    <span
      className={cn('group relative inline-flex', full && 'w-full')}
      tabIndex={0}
      aria-label={disabledReason}
    >
      {btn}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-max max-w-[260px] -translate-x-1/2 rounded-md bg-navy-900 px-3 py-2 text-body-sm text-white opacity-0 shadow-2 transition-opacity duration-fast group-hover:opacity-100 group-focus:opacity-100"
      >
        {disabledReason}
      </span>
    </span>
  )
})

export function LinkButton({
  href,
  variant = 'primary',
  size = 'md',
  full,
  className,
  children,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  variant?: ButtonVariant
  size?: ButtonSize
  full?: boolean
}) {
  return (
    <Link href={href} className={buttonClass(variant, size, cn(full && 'w-full', className))} {...rest}>
      {children}
    </Link>
  )
}
