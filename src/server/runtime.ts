import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'

export const SERVERLESS = !!process.env.VERCEL && !process.env.MIYO_BUILD
export const BUNDLE_ROOT = process.cwd()
export const DATA_ROOT = SERVERLESS ? '/tmp/miyo' : BUNDLE_ROOT

export function serverlessDatabaseUrl() {
  if (!SERVERLESS) return undefined
  const target = path.join(DATA_ROOT, 'beta.db')
  if (!existsSync(target)) {
    mkdirSync(DATA_ROOT, { recursive: true })
    copyFileSync(path.join(BUNDLE_ROOT, 'prisma', 'beta.db'), target)
  }
  return `file:${target}`
}
