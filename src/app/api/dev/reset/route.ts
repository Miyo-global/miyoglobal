import { demoToolsEnabled, ok, route } from '@/server/http'
import { db } from '@/server/db'
import { seed } from '@/server/seed'
import { fail } from '@/lib/errors'

let running: Promise<unknown> | null = null

export const POST = route(async () => {
  if (!demoToolsEnabled()) fail('DEMO_TOOLS_DISABLED', 'Demo tools are off on this build.')
  running = running ?? seed(db, { quiet: true }).finally(() => (running = null))
  await running
  return ok({ reset: true })
})
