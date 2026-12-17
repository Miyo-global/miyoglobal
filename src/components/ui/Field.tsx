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
    <label htmlFor={htmlFor} className={cn('mb-[7px] block text-label-md text-on-surface', className)}>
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
              'tabular text-label-sm',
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
        <p id={hid} className="mt-[6px] flex items-start gap-xs text-label-sm text-danger">
          <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-current" />
          {error}
        </p>
      ) : helper ? (
        <p id={hid} className="mt-[6px] text-label-sm text-text-secondary">
          {helper}
        </p>
      ) : null}
    </div>
  )
}

const base =
  'w-full rounded-[10px] border bg-surface-card px-[14px] text-base text-on-surface placeholder:text-stone-500 transition-[border-color,box-shadow] duration-fast hover:border-navy-500 focus:border-primary disabled:bg-surface-container disabled:text-text-secondary disabled:hover:border-field'

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }
>(function Input({ className, mono, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        base,
        'min-h-[48px] py-[11px]',
        mono && 'uppercase tracking-[0.08em]',
        rest['aria-invalid'] ? 'border-danger' : 'border-field',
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
          'min-h-[112px] py-[11px] leading-6',
          rest['aria-invalid'] ? 'border-danger' : 'border-field',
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
          'min-h-[48px] py-[11px] pr-9',
          rest['aria-invalid'] ? 'border-danger' : 'border-field',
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
        'flex min-h-[48px] items-center overflow-hidden rounded-[10px] border bg-surface-card focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-focus',
        rest['aria-invalid'] ? 'border-danger' : 'border-field',
        className,
      )}
    >
      <span className="flex items-center self-stretch border-r border-outline bg-surface px-md text-label-md text-text-secondary">
        {prefix}
      </span>
      <input
        ref={ref}
        inputMode="decimal"
        className="tabular h-full w-full min-w-0 bg-transparent px-[14px] text-base text-on-surface focus:outline-none"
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
        'flex min-h-[44px] cursor-pointer items-start gap-md py-[10px] text-body-md text-on-surface',
        className,
      )}
    >
      <input type="checkbox" className="mt-[2px] size-5 shrink-0 rounded accent-primary" {...rest} />
      <span>{label}</span>
    </label>
  )
}

export function ErrorSummary({ errors }: { errors: { field: string; message: string }[] }) {
  if (!errors.length) return null
  return (
    <div
      role="alert"
      className="mb-xl rounded-lg border border-danger-border/70 bg-danger-container px-lg py-[14px]"
    >
      <p className="font-heading font-bold text-on-danger-container">
        Fix {errors.length === 1 ? 'this' : `these ${errors.length}`} before you continue:
      </p>
      <ul className="mt-sm list-disc pl-5 text-body-sm text-on-danger-container">
        {errors.map((e) => (
          <li key={e.field}>
            <a className="underline decoration-1 underline-offset-2" href={`#${e.field}`}>
              {e.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
