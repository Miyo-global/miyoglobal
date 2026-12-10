import { execFileSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'

const env = { ...process.env, MIYO_BUILD: '1', DATABASE_URL: 'file:./beta.db' }
const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { stdio: 'inherit', env })

for (const f of ['prisma/beta.db', 'prisma/beta.db-journal']) rmSync(f, { force: true })
if (!existsSync('node_modules/ffmpeg-static/ffmpeg')) run('node', ['node_modules/ffmpeg-static/install.js'])
run('npx', ['prisma', 'generate'])
run('npx', ['prisma', 'migrate', 'deploy'])
run('node', ['--import', 'tsx', 'scripts/make-sample-videos.ts'])
run('node', ['--import', 'tsx', 'prisma/seed.ts'])
run('npx', ['next', 'build'])
