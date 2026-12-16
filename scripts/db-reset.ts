import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { assertDisposable } from '../src/server/disposable'

assertDisposable('reset the database')

const url = process.env.DATABASE_URL ?? 'file:./dev.db'
if (url.startsWith('file:')) {
  const file = `prisma/${url.slice(5).replace(/^\.\//, '')}`
  for (const f of [file, `${file}-journal`]) rmSync(f, { force: true })
}
execFileSync('npx', ['prisma', 'migrate', 'deploy'], { stdio: 'inherit' })
execFileSync('node', ['--import', 'tsx', 'prisma/seed.ts'], { stdio: 'inherit' })
