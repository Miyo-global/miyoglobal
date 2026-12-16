import Link from 'next/link'
import { forwardRef } from 'react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'danger-solid'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-secondary-navy border border-primary',
  /** Kept for existing call sites. There is one main action style: navy. */
  accent: 'bg-primary text-on-primary hover:bg-secondary-navy border border-primary',
  secondary: 'bg-surface-card text-on-surface border border-field hover:bg-surface-container',
  ghost: 'bg-transparent text-primary border border-transparent hover:bg-surface-container',
  danger: 'bg-surface-card text-danger border border-danger-container hover:bg-danger-container',
  'danger-solid': 'bg-danger text-on-danger border border-danger hover:opacity-90',
}
const SIZE: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-md py-xs text-label-md',
  md: 'min-h-[44px] px-lg py-sm text-label-lg',
  lg: 'min-h-[48px] px-xl py-md text-label-lg',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra?: string) {
  return cn(
    'inline-flex select-none items-center justify-center gap-sm rounded font-medium transition-colors duration-state-change ease-state-change',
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
        className="pointer-events-none absolute bottom-full right-0 z-30 mb-2 w-max max-w-[260px] rounded bg-primary px-md py-sm text-body-sm text-on-primary opacity-0 shadow-2 transition-opacity duration-fast group-hover:opacity-100 group-focus:opacity-100"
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
