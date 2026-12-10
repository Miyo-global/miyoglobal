import { z } from 'zod'
import { ok, route, rateLimit, clientIp } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { matchForUser, sendMessage, threadMessages } from '@/server/services/chat'
import { readFiles, requireMax } from '@/server/upload'
import { storage } from '@/server/adapters/storage'
import { processVideo } from '@/server/media'
import { fail } from '@/lib/errors'

export const GET = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser()
  return ok(await threadMessages(u, id, new URL(req.url).searchParams.get('after')))
})

const Text = z.object({
  kind: z.enum(['TEXT', 'VIDEO_QUESTION']),
  body: z.string().max(2000, 'Messages can be up to 2,000 characters.'),
  meta: z.record(z.string(), z.unknown()).optional(),
})

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser()
  rateLimit(`chat:${clientIp(req)}:${u.id}`, process.env.DEMO_TOOLS_ENABLED === 'true' ? 60 : 10)
  if ((req.headers.get('content-type') ?? '').includes('multipart/form-data')) {
    await matchForUser(u, id)
    const { files, form } = await readFiles(req, 'file')
    if (!files.length) fail('VALIDATION', 'Record an answer first.')
    requireMax(files, 50, 'Answers can be up to 50 MB.')
    const out = await processVideo([files[0]])
    if (out.total > 90.5) fail('TOO_LONG', 'Answers can be up to 90 seconds.')
    const key = `answers/${id}/${Date.now()}.mp4`
    await storage.putObject(key, out.video, 'video/mp4')
    return ok(
      await sendMessage(u, id, {
        kind: 'VIDEO_ANSWER',
        body: String(form.get('body') ?? 'Video answer'),
        videoKey: key,
        meta: { questionId: String(form.get('questionId') ?? ''), durationSec: Math.round(out.total) },
      }),
      201,
    )
  }
  const raw = await req.json().catch(() => ({}))
  const v = Text.parse(raw)
  return ok(await sendMessage(u, id, v), 201)
})
