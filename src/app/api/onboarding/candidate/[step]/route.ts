import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { saveCandidateStep, saveForLater } from '@/server/services/onboarding'

export const POST = route<{ step: string }>(async (req, { step }) => {
  const u = await apiUser('CANDIDATE')
  const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>
  if (raw.later) return ok(await saveForLater(u, Number(step)))
  return ok(await saveCandidateStep(u, Number(step), raw))
})
