import { LogoutLink } from '@/components/ui/LogoutLink'

/** Thin demo/context bar at the top of the recruiter and MIYO desk workspaces (Stitch). */
export function TopBar({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-sm border-b border-outline bg-surface-container px-lg py-xs text-label-sm sm:px-xl"
      data-testid="demo-banner"
    >
      <span className="min-w-0 truncate">{children}</span>
      <div className="flex items-center gap-md">
        {right}
        <LogoutLink className="text-text-secondary underline">Switch persona</LogoutLink>
      </div>
    </div>
  )
}
