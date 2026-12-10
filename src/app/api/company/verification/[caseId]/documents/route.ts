import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { addDocument } from '@/server/services/verification'
import { readFiles, requireMax } from '@/server/upload'
import { storage } from '@/server/adapters/storage'
import { fail } from '@/lib/errors'

export const POST = route<{ caseId: string }>(async (req, { caseId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const { files } = await readFiles(req, 'file')
  if (!files.length) fail('VALIDATION', 'Choose a file to upload.')
  requireMax(files, 5, 'Documents can be up to 5 MB.')
  return ok(
    await addDocument(ctx.company.id, caseId, files[0], (k, d) =>
      storage.putObject(k, d, 'application/octet-stream'),
    ),
    201,
  )
})
