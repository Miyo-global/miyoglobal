import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

// Creates .env.local from .env.example with a random SESSION_SECRET, and .env for Prisma CLI.
if (!existsSync('.env.local')) {
  const example = readFileSync('.env.example', 'utf8')
  const secret = randomBytes(32).toString('hex')
  writeFileSync('.env.local', example.replace('SESSION_SECRET=""', `SESSION_SECRET="${secret}"`))
  console.log('Wrote .env.local')
}
if (!existsSync('.env')) {
  writeFileSync('.env', 'DATABASE_URL="file:./dev.db"\n')
  console.log('Wrote .env (DATABASE_URL only)')
}
