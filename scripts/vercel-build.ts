import { execFileSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'

const shared = !!process.env.BETA_DATABASE_URL
const env = shared
  ? {
      ...process.env,
      MIYO_BUILD: '1',
      BETA_DIRECT_URL: process.env.BETA_DIRECT_URL || process.env.BETA_DATABASE_URL,
    }
  : { ...process.env, MIYO_BUILD: '1', DATABASE_URL: 'file:./beta.db' }
const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { stdio: 'inherit', env })

if (!existsSync('node_modules/ffmpeg-static/ffmpeg')) run('node', ['node_modules/ffmpeg-static/install.js'])
run('node', ['--import', 'tsx', 'scripts/make-sample-videos.ts'])

if (shared) {
  // Shared Postgres: apply the schema without dropping data, and seed only an empty database
  // (or when BETA_RESEED=1), so testers' changes survive redeploys.
  run('node', ['--import', 'tsx', 'scripts/postgres-schema.ts'])
  run('npx', ['prisma', 'generate', '--schema', 'prisma/schema.postgres.prisma'])
  run('npx', ['prisma', 'db', 'push', '--schema', 'prisma/schema.postgres.prisma', '--skip-generate'])
  run('node', ['--import', 'tsx', 'scripts/seed-if-empty.ts'])
} else {
  for (const f of ['prisma/beta.db', 'prisma/beta.db-journal']) rmSync(f, { force: true })
  run('npx', ['prisma', 'generate'])
  run('npx', ['prisma', 'migrate', 'deploy'])
  run('node', ['--import', 'tsx', 'prisma/seed.ts'])
}
run('npx', ['next', 'build'])
