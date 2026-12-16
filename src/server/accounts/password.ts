import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

// OWASP Password Storage Cheat Sheet: scrypt N=2^16, r=8, p=2 (64 MB per hash).
const PARAMS = { N: 65536, r: 8, p: 2 }

const derive = (password: string, salt: Buffer, { N, r, p }: typeof PARAMS) =>
  new Promise<Buffer>((ok, no) => {
    const opts: ScryptOptions = { N, r, p, maxmem: 256 * N * r }
    scrypt(password.normalize('NFKC'), salt, 32, opts, (e, k) => (e ? no(e) : ok(k)))
  })

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await derive(password, salt, PARAMS)
  return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString('base64')}$${key.toString('base64')}`
}

export async function verifyPassword({ hash, password }: { hash: string; password: string }) {
  const [kind, N, r, p, salt, key] = hash.split('$')
  if (kind !== 'scrypt' || !salt || !key) return false
  const want = Buffer.from(key, 'base64')
  const got = await derive(password, Buffer.from(salt, 'base64'), { N: +N, r: +r, p: +p })
  return want.length === got.length && timingSafeEqual(want, got)
}
