import { NextResponse } from 'next/server'
import { contentTypeFor, storage, verifyMedia } from '@/server/adapters/storage'
import { currentUser } from '@/server/auth/session'
import { mayRead } from '@/server/media-access'

export async function GET(req: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const { key: parts } = await ctx.params
  const key = parts.map(decodeURIComponent).join('/')
  const url = new URL(req.url)
  const pub = url.searchParams.get('pub') === '1'
  const ok = verifyMedia(key, Number(url.searchParams.get('exp')), pub, url.searchParams.get('sig') ?? '')
  if (!ok)
    return NextResponse.json(
      { error: { code: 'FORBIDDEN', message: 'This link expired. Reload the page.' } },
      { status: 403 },
    )
  const user = await currentUser()
  if (!pub && !user)
    return NextResponse.json(
      { error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } },
      { status: 401 },
    )
  // The link only proves where it came from. Whether this person may see the file is decided now.
  if (!(await mayRead(user, key, pub)))
    return NextResponse.json(
      { error: { code: 'FORBIDDEN', message: 'This file is not shared with you.' } },
      { status: 403 },
    )
  const data = await storage.getObject(key)
  if (!data)
    return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'File not found.' } }, { status: 404 })
  const type = contentTypeFor(key)
  const headers: Record<string, string> = {
    'content-type': type,
    'accept-ranges': 'bytes',
    // Never reused from a cache: access can be withdrawn at any moment.
    'cache-control': 'private, no-store',
    'content-disposition': 'inline',
  }
  const range = req.headers.get('range')
  if (range) {
    const m = range.match(/bytes=(\d*)-(\d*)/)
    const start = m?.[1] ? Number(m[1]) : 0
    const end = m?.[2] ? Math.min(Number(m[2]), data.length - 1) : data.length - 1
    if (start >= data.length)
      return new NextResponse(null, { status: 416, headers: { 'content-range': `bytes */${data.length}` } })
    return new NextResponse(new Uint8Array(data.subarray(start, end + 1)), {
      status: 206,
      headers: {
        ...headers,
        'content-range': `bytes ${start}-${end}/${data.length}`,
        'content-length': String(end - start + 1),
      },
    })
  }
  return new NextResponse(new Uint8Array(data), {
    headers: { ...headers, 'content-length': String(data.length) },
  })
}
