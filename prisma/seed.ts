import { PrismaClient } from '@prisma/client'
import { seed } from '../src/server/seed'

const db = new PrismaClient()
seed(db)
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
