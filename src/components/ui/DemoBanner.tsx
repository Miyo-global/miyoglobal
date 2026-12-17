import { LogoutLink } from './LogoutLink'

const ROLE_LABEL: Record<string, string> = {
  CANDIDATE: 'Candidate',
  RECRUITER: 'Recruiter',
  ADMIN: 'MIYO desk',
}

/** Context strip for screens outside a workspace shell (onboarding): who is signed in, and that it is sample data. */
export function DemoBanner({
  name,
  role,
  org,
  right,
  live,
}: {
  name: string
  role: string
  org?: string | null
  right?: React.ReactNode
  live?: boolean
}) {
  return (
    <div
      className="flex min-h-[48px] flex-wrap items-center justify-between gap-x-md gap-y-xs border-b border-outline bg-surface-card px-lg py-xs text-label-sm text-text-secondary sm:px-2xl"
      data-testid="demo-banner"
    >
      <span className="flex min-w-0 items-center gap-sm">
        <span
          className={
            live
              ? 'shrink-0 rounded-full bg-success-container px-[10px] py-[3px] text-[0.8125rem] font-bold text-on-success-container'
              : 'shrink-0 rounded-full bg-gold-container px-[10px] py-[3px] text-[0.8125rem] font-bold text-on-gold-container'
          }
        >
          {live ? 'Verified workspace' : 'Sample data'}
        </span>
        <span className="truncate">
          <span className="font-semibold text-primary">{name}</span> · {ROLE_LABEL[role] ?? role}
          {org ? `, ${org}` : ''}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-md">
        {right}
        <LogoutLink className="inline-flex min-h-[40px] items-center rounded-[10px] px-sm font-semibold text-text-secondary hover:bg-surface hover:text-primary">
          {live ? 'Sign out' : 'Switch persona'}
        </LogoutLink>
      </span>
    </div>
  )
}
