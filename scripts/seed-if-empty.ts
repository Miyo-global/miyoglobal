import { PrismaClient } from '@prisma/client'
import { seed } from '../src/server/seed'

const db = new PrismaClient()
;(async () => {
  const users = await db.user.count()
  if (users > 0 && process.env.BETA_RESEED !== '1') {
    console.log(`[seed] database already has ${users} users; keeping its data`)
    return
  }
  await seed(db)
})()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
