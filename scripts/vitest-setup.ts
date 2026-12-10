import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'

export default function setup() {
  for (const f of ['prisma/vitest.db', 'prisma/vitest.db-journal']) rmSync(f, { force: true })
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: 'file:./vitest.db' },
    stdio: 'ignore',
  })
}
