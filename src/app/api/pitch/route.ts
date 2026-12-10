import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { createDraft, profileForUser } from '@/server/services/pitch'
import { track } from '@/server/events'

export const POST = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const method = new URL(req.url).searchParams.get('method') === 'upload' ? 'UPLOAD' : 'RECORD'
  const r = await createDraft(p.id)
  await track('pitch_recording_started', { method }, { userId: u.id, role: 'CANDIDATE' })
  return ok(r, 201)
})
