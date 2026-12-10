import { fail } from '@/lib/errors'

export async function readFiles(req: Request, field: string | string[]) {
  const form = await req.formData()
  const fields = Array.isArray(field) ? field : [field]
  const out: { data: Buffer; ext: string; name: string; type: string }[] = []
  for (const f of fields) {
    for (const v of form.getAll(f)) {
      if (typeof v === 'string') continue
      const name = v.name || 'file'
      const ext =
        (name.split('.').pop() || v.type.split('/')[1] || 'bin')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .slice(0, 5) || 'bin'
      out.push({
        data: Buffer.from(await v.arrayBuffer()),
        ext: ext === 'quicktime' ? 'mov' : ext,
        name,
        type: v.type,
      })
    }
  }
  return { files: out, form }
}

export function requireMax(files: { data: Buffer }[], mb: number, message: string) {
  if (files.some((f) => f.data.length > mb * 1024 * 1024)) fail('TOO_LARGE', message)
}
