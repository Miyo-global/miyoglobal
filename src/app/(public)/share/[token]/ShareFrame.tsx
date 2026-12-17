import { Logo } from '@/components/shell/Wordmark'
import { LinkButton } from '@/components/ui/Button'
import type { LucideIcon } from '@/components/icons'
import { cn } from '@/lib/cn'

/** A quiet frame for a shared pitch: the logo once, no navigation into the workspace. */
export function ShareFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="border-b border-outline bg-surface-card">
        <div className="mx-auto flex h-[68px] max-w-content items-center gap-md px-lg sm:px-2xl">
          <Logo className="h-9" />
          <span className="text-label-md text-text-secondary">Shared profile</span>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-content flex-1 px-lg py-2xl sm:px-2xl lg:py-3xl">
        {children}
      </main>
    </div>
  )
}

export function ShareState({
  icon: Icon,
  tone,
  title,
  children,
}: {
  icon: LucideIcon
  tone: 'warning' | 'danger' | 'neutral'
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto flex max-w-[34rem] flex-col items-start gap-md rounded-xl border border-outline bg-surface-card p-5 sm:p-2xl">
      <span
        className={cn(
          'grid size-11 place-items-center rounded-[14px]',
          tone === 'warning' && 'bg-warning-container text-on-warning-container',
          tone === 'danger' && 'bg-danger-container text-on-danger-container',
          tone === 'neutral' && 'border border-outline bg-surface text-text-secondary',
        )}
      >
        <Icon size={22} strokeWidth={1.8} aria-hidden />
      </span>
      <h1 className="font-heading text-h2 text-primary">{title}</h1>
      <p className="text-body-md text-text-secondary">{children}</p>
      <p className="text-body-sm text-text-secondary">
        Share links show a candidate&apos;s pitch for a limited time without their contact details.
      </p>
      <LinkButton href="/" variant="secondary" className="mt-sm">
        About MIYO
      </LinkButton>
    </div>
  )
}
