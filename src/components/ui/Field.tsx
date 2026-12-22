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

export function ChoiceGroup({
  legend,
  helper,
  error,
  name,
  type = 'radio',
  options,
  value,
  onChange,
  columns = 2,
}: {
  legend: string
  helper?: React.ReactNode
  error?: string | null
  name: string
  type?: 'radio' | 'checkbox'
  options: { value: string; label: string; hint?: string }[]
  value: string | string[]
  onChange: (value: string) => void
  columns?: 1 | 2 | 3
}) {
  const id = useId()
  const on = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v)
  return (
    <fieldset id={name} aria-describedby={error || helper ? id : undefined}>
      <legend className="mb-2 text-label-md text-on-surface">{legend}</legend>
      <div
        className={cn(
          'grid gap-2',
          columns === 2 && 'grid-cols-2',
          columns === 3 && 'grid-cols-1 sm:grid-cols-3',
        )}
      >
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              'relative flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-2.5 transition-colors duration-fast',
              'has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
              on(o.value)
                ? 'border-primary bg-surface text-primary ring-1 ring-primary'
                : 'border-field bg-surface-card text-on-surface hover:border-navy-500',
            )}
          >
            <input
              type={type}
              name={name}
              value={o.value}
              checked={on(o.value)}
              onChange={() => onChange(o.value)}
              aria-invalid={error ? true : undefined}
              className="h-5 w-5 shrink-0 accent-primary focus-visible:outline-none"
            />
            <span className="min-w-0">
              <span className="block text-body-md font-medium">{o.label}</span>
              {o.hint && <span className="block text-body-sm text-text-secondary">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {(error || helper) && (
        <p id={id} className={cn('mt-[6px] text-label-sm', error ? 'text-danger' : 'text-text-secondary')}>
          {error || helper}
        </p>
      )}
    </fieldset>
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
