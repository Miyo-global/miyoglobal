import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { readFiles } from '@/server/upload'
import { profileForUser } from '@/server/services/pitch'
import { removeCandidateFile, saveCandidateFile } from '@/server/services/profile'
import { fail } from '@/lib/errors'

/** Uploads a résumé (PDF) or profile photo (JPG or PNG). Field `file`, form value `kind`. */
export const POST = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { files, form } = await readFiles(req, 'file')
  const kind = form.get('kind')
  if (kind !== 'resume' && kind !== 'photo') return fail('VALIDATION', 'Say which file this is.')
  if (files.length !== 1) return fail('VALIDATION', 'Choose one file.')
  return ok(await saveCandidateFile(p.id, u.id, kind, files[0].data), 201)
})

export const DELETE = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { kind } = await body(req, z.object({ kind: z.enum(['resume', 'photo']) }))
  return ok(await removeCandidateFile(p.id, kind))
})
