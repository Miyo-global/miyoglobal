import { createHmac, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pick } from '../select'
import { BUNDLE_ROOT, DATA_ROOT, SHARED_DB } from '../../runtime'
import { db } from '../../db'

export interface Storage {
  putObject(key: string, data: Buffer, contentType: string): Promise<void>
  getObject(key: string): Promise<Buffer | null>
  exists(key: string): Promise<boolean>
  getSignedUrl(key: string, ttlSec?: number, opts?: { public?: boolean }): string
  delete(key: string): Promise<void>
}

export const STORAGE_ROOT = path.join(DATA_ROOT, 'storage')
const BUNDLED_ROOT = path.join(BUNDLE_ROOT, 'storage')

function secret() {
  return process.env.SESSION_SECRET || 'dev-only-session-secret-change-me-please-32'
}

export function signMedia(key: string, exp: number, pub: boolean) {
  return createHmac('sha256', secret()).update(`${key}|${exp}|${pub ? 1 : 0}`).digest('hex').slice(0, 32)
}

export function verifyMedia(key: string, exp: number, pub: boolean, sig: string) {
  const want = Buffer.from(signMedia(key, exp, pub))
  const got = Buffer.from(sig || '')
  return want.length === got.length && timingSafeEqual(want, got) && exp * 1000 > Date.now()
}

const safe = (key: string, root = STORAGE_ROOT) => {
  const p = path.normalize(path.join(root, key))
  if (!p.startsWith(root)) throw new Error('Bad storage key')
  return p
}

const readable = async (key: string) => {
  const p = safe(key)
  if (STORAGE_ROOT === BUNDLED_ROOT) return p
  try {
    await stat(p)
    return p
  } catch {
    return safe(key, BUNDLED_ROOT)
  }
}

const local: Storage = {
  async putObject(key, data) {
    const p = safe(key)
    await mkdir(path.dirname(p), { recursive: true })
    await writeFile(p, data)
  },
  async getObject(key) {
    try {
      return await readFile(await readable(key))
    } catch {
      return null
    }
  },
  async exists(key) {
    try {
      await stat(await readable(key))
      return true
    } catch {
      return false
    }
  },
  getSignedUrl(key, ttlSec = 600, opts = {}) {
    const exp = Math.floor(Date.now() / 1000) + ttlSec
    const pub = !!opts.public
    const enc = key.split('/').map(encodeURIComponent).join('/')
    return `/api/media/${enc}?exp=${exp}&sig=${signMedia(key, exp, pub)}${pub ? '&pub=1' : ''}`
  },
  async delete(key) {
    await rm(safe(key), { force: true })
  },
}

/** Keeps objects in the MediaObject table so every server instance sees the same uploads. */
const database: Storage = {
  async putObject(key, data, contentType) {
    const bytes = new Uint8Array(data)
    await db.mediaObject.upsert({
      where: { key },
      create: { key, contentType, data: bytes },
      update: { contentType, data: bytes },
    })
  },
  async getObject(key) {
    const row = await db.mediaObject.findUnique({ where: { key }, select: { data: true } })
    return row ? Buffer.from(row.data) : null
  },
  async exists(key) {
    return (await db.mediaObject.count({ where: { key } })) > 0
  },
  getSignedUrl: local.getSignedUrl,
  async delete(key) {
    await db.mediaObject.deleteMany({ where: { key } })
  },
}

export const STORAGE_KIND: 'database' | 'local' =
  SHARED_DB || process.env.STORAGE_PROVIDER === 'database' ? 'database' : 'local'

export const storage: Storage = STORAGE_KIND === 'database' ? database : pick('storage', 'STORAGE_PROVIDER', local, {
  r2: { keyVar: 'S3_ACCESS_KEY_ID' },
  s3: { keyVar: 'S3_ACCESS_KEY_ID' },
})

export function contentTypeFor(key: string) {
  const ext = key.split('.').pop()?.toLowerCase()
  return (
    {
      mp4: 'video/mp4',
      webm: 'video/webm',
      mov: 'video/quicktime',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      vtt: 'text/vtt',
      pdf: 'application/pdf',
      json: 'application/json',
    }[ext ?? ''] ?? 'application/octet-stream'
  )
}
