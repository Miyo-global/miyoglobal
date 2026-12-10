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
    <label htmlFor={htmlFor} className={cn('mb-1.5 block text-label text-stone-800', className)}>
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

/** Label above, helper below; an error replaces the helper (DESIGN_SYSTEM §7.2). */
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
              counter.value > counter.max ? 'text-danger' : 'text-stone-600',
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
        <p id={hid} className="mt-1.5 text-body-sm text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={hid} className="mt-1.5 text-body-sm text-stone-600">
          {helper}
        </p>
      ) : null}
    </div>
  )
}

const base =
  'w-full rounded-sm border bg-white px-3 text-body text-ink placeholder:text-stone-500 transition-shadow duration-fast focus:shadow-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-gold-500 disabled:bg-stone-100 disabled:text-stone-500'

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }
>(function Input({ className, mono, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        base,
        'h-10',
        mono && 'font-mono uppercase tracking-wide',
        rest['aria-invalid'] ? 'border-danger' : 'border-stone-300',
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
          'min-h-[96px] py-2',
          rest['aria-invalid'] ? 'border-danger' : 'border-stone-300',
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
          'h-10 pr-8',
          rest['aria-invalid'] ? 'border-danger' : 'border-stone-300',
          className,
        )}
        {...rest}
      >
        {children}
      </select>
    )
  },
)

/** Currency input with a fixed mono prefix (₹ or AED) and an optional unit suffix. */
export const CurrencyInput = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { prefix: string; suffix?: string }
>(function CurrencyInput({ prefix, suffix, className, ...rest }, ref) {
  return (
    <div
      className={cn(
        'flex h-10 items-center rounded-sm border bg-white focus-within:shadow-1',
        rest['aria-invalid'] ? 'border-danger' : 'border-stone-300',
        className,
      )}
    >
      <span className="pl-3 pr-2 font-mono text-mono text-stone-600">{prefix}</span>
      <input
        ref={ref}
        inputMode="decimal"
        className="h-full w-full min-w-0 bg-transparent pr-2 font-mono text-body text-ink focus:outline-none"
        {...rest}
      />
      {suffix && <span className="whitespace-nowrap pr-3 text-body-sm text-stone-600">{suffix}</span>}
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
        'flex min-h-[44px] cursor-pointer items-start gap-3 py-2 text-body text-stone-800',
        className,
      )}
    >
      <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-navy-900" {...rest} />
      <span>{label}</span>
    </label>
  )
}

export function ErrorSummary({ errors }: { errors: { field: string; message: string }[] }) {
  if (!errors.length) return null
  return (
    <div role="alert" className="mb-6 rounded-lg border border-danger-border bg-danger-bg p-4">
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
