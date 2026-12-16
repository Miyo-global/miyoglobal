import { demoToolsEnabled, ok, route } from '@/server/http'
import { rawDb } from '@/server/db'
import { disposableReason } from '@/server/disposable'
import { seed } from '@/server/seed'
import { fail } from '@/lib/errors'

let running: Promise<unknown> | null = null

export const POST = route(async () => {
  if (!demoToolsEnabled()) fail('DEMO_TOOLS_DISABLED', 'Demo tools are off on this build.')
  const reason = disposableReason()
  if (reason) fail('DEMO_TOOLS_DISABLED', `Reset is refused: ${reason}.`)
  running = running ?? seed(rawDb, { quiet: true }).finally(() => (running = null))
  await running
  return ok({ reset: true })
})
