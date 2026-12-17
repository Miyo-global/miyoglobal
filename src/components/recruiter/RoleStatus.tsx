import { StatusChip } from '@/components/ui/Chips'

const MAP: Record<string, [string, 'success' | 'neutral' | 'warning' | 'danger' | 'info']> = {
  OPEN: ['Active', 'success'],
  DRAFT: ['Draft', 'neutral'],
  PAUSED: ['Paused', 'warning'],
  CLOSED: ['Closed', 'neutral'],
  FILLED: ['Filled', 'info'],
}

export function RoleStatus({ status }: { status: string }) {
  const [l, t] = MAP[status] ?? MAP.DRAFT
  return <StatusChip tone={t}>{l}</StatusChip>
}

/** Why a draft can't be published yet, in the order the person should fix it. Mirrors the publish checks. */
export function publishBlockers(
  r: { title: string; city: string; summary: string; payMinMinor: number; payMaxMinor: number },
  o: { requiredSkills: number; verified: boolean; open: number; limit: number; planName: string },
) {
  const missing = [
    !r.title.trim() && 'a title',
    !o.requiredSkills && 'a required skill',
    (!r.payMinMinor || !r.payMaxMinor) && 'a pay band',
    !r.city.trim() && 'a city',
    !r.summary.trim() && 'a summary',
  ].filter(Boolean) as string[]
  const out: string[] = []
  if (!o.verified) out.push('Verify your company to publish.')
  if (missing.length) out.push(`Add ${missing.join(', ')}.`)
  if (o.limit !== -1 && o.open >= o.limit)
    out.push(`${o.planName} allows ${o.limit} open ${o.limit === 1 ? 'role' : 'roles'}. Close one first.`)
  return out
}
