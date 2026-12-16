/**
 * Adds new sample data to a database that is already in use. Prints what it would do; pass --apply to write.
 * Never deletes, never reseeds, skips anything a tester changed. See src/server/seed/fixtures.ts.
 */
import { PrismaClient } from '@prisma/client'
import { applyFixtures } from '../src/server/seed/fixtures'

const db = new PrismaClient()
const apply = process.argv.includes('--apply')
applyFixtures(db, { dryRun: !apply })
  .then((r) => {
    console.log(
      `[fixtures] ${apply ? 'applied' : 'dry run'}: ${r.created.length} created, ${r.updated.length} updated, ${r.skipped.length} skipped`,
    )
    for (const k of ['created', 'updated', 'skipped'] as const)
      for (const x of r[k]) console.log(`  ${k}: ${x}`)
    if (r.undo.length) console.log(`[fixtures] undo list\n${r.undo.map((x) => `  ${x}`).join('\n')}`)
  })
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
