import { z } from 'zod'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { addCertificate } from '@/server/services/profile'
import { readFiles, requireMax } from '@/server/upload'

const Schema = z.object({
  name: z.string().trim().min(1, 'Enter the certificate name.').max(120),
  issuer: z.string().trim().min(1, 'Enter who issued it.').max(100),
  issuedOn: z.string().min(7, 'Enter the date it was issued.'),
})

export const POST = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { files, form } = await readFiles(req, 'file')
  requireMax(files, 5, 'Certificates can be up to 5 MB.')
  const v = Schema.parse(
    Object.fromEntries(['name', 'issuer', 'issuedOn'].map((k) => [k, String(form.get(k) ?? '')])),
  )
  return ok(await addCertificate(p.id, { ...v, file: files[0] ?? null }), 201)
})
