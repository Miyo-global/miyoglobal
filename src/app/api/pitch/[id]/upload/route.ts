import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser, uploadPitch } from '@/server/services/pitch'
import { readFiles, requireMax } from '@/server/upload'

export const PUT = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { files, form } = await readFiles(req, ['segment0', 'segment1', 'segment2', 'file'])
  requireMax(files, 100, 'Pitches can be up to 100 MB.')
  const method = form.get('method') === 'UPLOAD' ? 'UPLOAD' : 'RECORD'
  return ok(await uploadPitch(p.id, id, files, method))
})
