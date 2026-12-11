import { LogoutLink } from './LogoutLink'

const ROLE_LABEL: Record<string, string> = {
  CANDIDATE: 'Candidate',
  RECRUITER: 'Recruiter',
  ADMIN: 'MIYO desk',
}

export function DemoBanner({ name, role, org }: { name: string; role: string; org?: string | null }) {
  return (
    <div
      className="on-navy flex h-8 items-center gap-2 overflow-hidden bg-deep-navy px-3 text-[12px] text-outline-strong sm:text-[13px]"
      data-testid="demo-banner"
    >
      <span className="truncate">
        <span className="hidden sm:inline">Demo build · sample data · </span>signed in as{' '}
        <span className="text-on-primary">{name}</span>{' '}
        <span className="font-mono">
          ({ROLE_LABEL[role] ?? role}
          {org ? `, ${org}` : ''})
        </span>
      </span>
      <span aria-hidden>·</span>
      <LogoutLink className="shrink-0 text-brand-gold underline-offset-2 hover:underline">
        Switch account
      </LogoutLink>
    </div>
  )
}
