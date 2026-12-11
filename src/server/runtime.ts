import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'

export const SERVERLESS = !!process.env.VERCEL && !process.env.MIYO_BUILD
export const BUNDLE_ROOT = process.cwd()
export const DATA_ROOT = SERVERLESS ? '/tmp/miyo' : BUNDLE_ROOT

/**
 * Hosted beta with a shared Postgres database (BETA_DATABASE_URL). Every server instance then reads
 * and writes the same data, and uploads are kept in the database too.
 */
export const SHARED_DB = !!process.env.BETA_DATABASE_URL

/** Without a shared database, serverless instances fall back to a throwaway copy of the bundled demo data. */
export function serverlessDatabaseUrl() {
  if (!SERVERLESS || SHARED_DB) return undefined
  const target = path.join(DATA_ROOT, 'beta.db')
  if (!existsSync(target)) {
    mkdirSync(DATA_ROOT, { recursive: true })
    copyFileSync(path.join(BUNDLE_ROOT, 'prisma', 'beta.db'), target)
  }
  return `file:${target}`
}
