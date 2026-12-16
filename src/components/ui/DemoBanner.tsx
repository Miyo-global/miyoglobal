import { LogoutLink } from './LogoutLink'

const ROLE_LABEL: Record<string, string> = {
  CANDIDATE: 'Candidate',
  RECRUITER: 'Recruiter',
  ADMIN: 'MIYO desk',
}

/** Navy demo strip shown above the candidate app (Stitch). */
export function DemoBanner({
  name,
  role,
  org,
  right,
}: {
  name: string
  role: string
  org?: string | null
  right?: React.ReactNode
}) {
  return (
    <div
      className="on-navy flex items-center justify-between gap-sm bg-primary px-lg py-xs text-label-sm text-on-primary"
      data-testid="demo-banner"
    >
      <span className="truncate">
        Sample data · {name} ({ROLE_LABEL[role] ?? role}
        {org ? `, ${org}` : ''})
      </span>
      <span className="flex shrink-0 items-center gap-md">
        {right}
        <LogoutLink className="text-outline-strong underline">Switch persona</LogoutLink>
      </span>
    </div>
  )
}
