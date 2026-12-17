import { cn } from '@/lib/cn'

/**
 * Candidate page title. On phones the candidate header bar already names the screen, so the h1 stays for
 * screen readers only there and the description and actions lead instead.
 */
export function PageTop({
  title,
  children,
  actions,
  className,
}: {
  title: React.ReactNode
  children?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-x-xl gap-y-md lg:mb-sm', className)}>
      <div className="min-w-0 max-w-3xl">
        <h1 className="sr-only font-heading text-h1 text-primary lg:not-sr-only">{title}</h1>
        {children && <div className="text-body-md text-text-secondary lg:mt-sm">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-sm">{actions}</div>}
    </header>
  )
}

/** The one most important next step on a screen: navy panel, light text, gold action. */
export function RailPanel({
  title,
  children,
  action,
  className,
}: {
  title: React.ReactNode
  children?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-xl bg-primary p-5 text-on-primary sm:p-[26px]', className)}>
      <h2 className="font-heading text-title-lg text-on-primary">{title}</h2>
      {children && <div className="mt-sm text-body-md text-navy-100">{children}</div>}
      {action && <div className="mt-lg flex flex-wrap gap-sm">{action}</div>}
    </section>
  )
}
