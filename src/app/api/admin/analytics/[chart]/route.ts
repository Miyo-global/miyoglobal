import { NextResponse } from 'next/server'
import { route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { adminCharts } from '@/server/services/analytics'
import { fail } from '@/lib/errors'

export const GET = route<{ chart: string }>(async (req, { chart }) => {
  await apiUser('ADMIN')
  const name = chart.replace(/\.csv$/, '')
  const range = Number(new URL(req.url).searchParams.get('range') ?? 30)
  const data = (await adminCharts([7, 30, 90].includes(range) ? range : 30)) as unknown as Record<
    string,
    Record<string, unknown>[]
  >
  const rows = data[name]
  if (!Array.isArray(rows)) return fail('NOT_FOUND', 'Unknown chart.')
  const cols = rows.length ? Object.keys(rows[0]) : []
  const csv = [
    cols.join(','),
    ...rows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? '')).join(',')),
  ].join('\n')
  return new NextResponse(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="miyo-${name}-${range}d.csv"`,
    },
  })
})
