import { StatusChip } from '@/components/ui/Chips'

const MAP: Record<string, [string, 'success' | 'neutral' | 'warning' | 'danger' | 'info']> = {
  OPEN: ['Active', 'success'],
  DRAFT: ['Draft', 'neutral'],
  PAUSED: ['Paused', 'neutral'],
  CLOSED: ['Closed', 'neutral'],
  FILLED: ['Filled', 'info'],
}

export function RoleStatus({ status }: { status: string }) {
  const [l, t] = MAP[status] ?? MAP.DRAFT
  return <StatusChip tone={t}>{l}</StatusChip>
}
