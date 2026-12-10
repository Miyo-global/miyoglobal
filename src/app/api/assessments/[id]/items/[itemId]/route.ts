import { z } from 'zod'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { saveAnswer } from '@/server/services/assessments'
import { readFiles, requireMax } from '@/server/upload'
import { processVideo } from '@/server/media'
import { storage } from '@/server/adapters/storage'
import { fail } from '@/lib/errors'

export const PUT = route<{ id: string; itemId: string }>(async (req, { id, itemId }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  if ((req.headers.get('content-type') ?? '').includes('multipart/form-data')) {
    const { files, form } = await readFiles(req, 'file')
    if (!files.length) fail('VALIDATION', 'Record an answer first.')
    requireMax(files, 60, 'Answers can be up to 60 MB.')
    const out = await processVideo([files[0]])
    if (out.total > 125) fail('TOO_LONG', 'Answers can be up to 2 minutes.')
    const key = `assessments/${id}/${itemId}.mp4`
    await storage.putObject(key, out.video, 'video/mp4')
    return ok(
      await saveAnswer(p.id, id, itemId, {
        videoKey: key,
        timeSpentSec: Number(form.get('timeSpentSec') ?? 0),
      }),
    )
  }
  const v = z
    .object({
      response: z.string().max(4000).nullable().optional(),
      timeSpentSec: z.number().int().min(0).max(3600).optional(),
    })
    .parse(await req.json().catch(() => ({})))
  return ok(await saveAnswer(p.id, id, itemId, v))
})
