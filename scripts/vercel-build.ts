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
  // Shared Postgres: apply the schema without dropping data, and seed only an empty database, so testers' changes survive redeploys.
  run('node', ['--import', 'tsx', 'scripts/postgres-schema.ts'])
  run('npx', ['prisma', 'generate', '--schema', 'prisma/schema.postgres.prisma'])
  // New unique columns first, so db push never has to add a unique constraint to existing rows.
  run('npx', [
    'prisma',
    'db',
    'execute',
    '--schema',
    'prisma/schema.postgres.prisma',
    '--file',
    'prisma/postgres-prepush.sql',
  ])
  run('npx', ['prisma', 'db', 'push', '--schema', 'prisma/schema.postgres.prisma', '--skip-generate'])
  run('node', ['--import', 'tsx', 'scripts/seed-if-empty.ts'])
  // Additive sample data for a database that already has testers' changes. A second run is a no-op.
  run('node', ['--import', 'tsx', 'scripts/fixture-update.ts'])
  run('node', ['--import', 'tsx', 'scripts/fixture-update.ts', '--apply'])
} else {
  for (const f of ['prisma/beta.db', 'prisma/beta.db-journal']) rmSync(f, { force: true })
  run('npx', ['prisma', 'generate'])
  run('npx', ['prisma', 'migrate', 'deploy'])
  run('node', ['--import', 'tsx', 'prisma/seed.ts'])
}
run('npx', ['next', 'build'])
