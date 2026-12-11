'use client'

import { forwardRef, useId } from 'react'
import { cn } from '@/lib/cn'

export function Label({
  htmlFor,
  children,
  className,
}: {
  htmlFor?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <label htmlFor={htmlFor} className={cn('mb-xs block text-label-md text-on-surface', className)}>
      {children}
    </label>
  )
}

type FieldProps = {
  label: string
  helper?: React.ReactNode
  error?: string | null
  id?: string
  className?: string
  counter?: { value: number; max: number }
  children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => React.ReactNode
}

export function Field({ label, helper, error, id, className, counter, children }: FieldProps) {
  const auto = useId()
  const fid = id ?? auto
  const hid = `${fid}-help`
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={fid}>{label}</Label>
        {counter && (
          <span
            className={cn(
              'font-mono text-body-sm',
              counter.value > counter.max ? 'text-danger' : 'text-text-secondary',
            )}
          >
            {counter.value}/{counter.max}
          </span>
        )}
      </div>
      {children({
        id: fid,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || helper ? hid : undefined,
      })}
      {error ? (
        <p id={hid} className="mt-xs text-body-sm text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={hid} className="mt-xs text-label-sm text-text-secondary">
          {helper}
        </p>
      ) : null}
    </div>
  )
}

const base =
  'w-full rounded border bg-surface-card px-md text-body-sm text-on-surface placeholder:text-text-secondary transition-shadow duration-state-change focus:shadow-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-gold disabled:bg-surface-container disabled:text-text-secondary'

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }
>(function Input({ className, mono, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        base,
        'min-h-[40px] py-sm',
        mono && 'font-mono uppercase tracking-wide',
        rest['aria-invalid'] ? 'border-danger' : 'border-outline',
        className,
      )}
      {...rest}
    />
  )
})

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...rest }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(
          base,
          'min-h-[96px] py-sm',
          rest['aria-invalid'] ? 'border-danger' : 'border-outline',
          className,
        )}
        {...rest}
      />
    )
  },
)

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...rest }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          base,
          'min-h-[40px] py-sm pr-8',
          rest['aria-invalid'] ? 'border-danger' : 'border-outline',
          className,
        )}
        {...rest}
      >
        {children}
      </select>
    )
  },
)

export const CurrencyInput = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { prefix: string; suffix?: string }
>(function CurrencyInput({ prefix, suffix, className, ...rest }, ref) {
  return (
    <div
      className={cn(
        'flex min-h-[40px] items-center overflow-hidden rounded border bg-surface-card focus-within:shadow-1',
        rest['aria-invalid'] ? 'border-danger' : 'border-outline',
        className,
      )}
    >
      <span className="self-stretch border-r border-outline bg-surface-container px-md py-sm font-mono text-mono-md text-on-surface">
        {prefix}
      </span>
      <input
        ref={ref}
        inputMode="decimal"
        className="h-full w-full min-w-0 bg-transparent px-md font-mono text-mono-md text-on-surface focus:outline-none"
        {...rest}
      />
      {suffix && <span className="whitespace-nowrap pr-3 text-body-sm text-text-secondary">{suffix}</span>}
    </div>
  )
})

export function Checkbox({
  label,
  className,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label: React.ReactNode }) {
  return (
    <label
      className={cn(
        'flex min-h-[44px] cursor-pointer items-start gap-md py-sm text-body-sm text-on-surface',
        className,
      )}
    >
      <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-primary" {...rest} />
      <span>{label}</span>
    </label>
  )
}

export function ErrorSummary({ errors }: { errors: { field: string; message: string }[] }) {
  if (!errors.length) return null
  return (
    <div role="alert" className="mb-6 rounded-md border border-danger-container bg-danger-container p-4">
      <p className="font-semibold text-danger">
        Fix {errors.length === 1 ? 'this' : `these ${errors.length}`} before you continue:
      </p>
      <ul className="mt-2 list-disc pl-5 text-body-sm text-danger">
        {errors.map((e) => (
          <li key={e.field}>
            <a className="underline" href={`#${e.field}`}>
              {e.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
