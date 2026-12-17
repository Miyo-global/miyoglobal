/**
 * Provisions verified MIYO desk staff. There is no page for this on purpose.
 *
 *   node --import tsx scripts/staff.ts add <email> "<Full name>" <OPS_ADMIN|RECRUITER|VERIFIER|FINANCE>
 *   node --import tsx scripts/staff.ts role <email> <role>
 *   node --import tsx scripts/staff.ts suspend <email>
 *   node --import tsx scripts/staff.ts list
 *
 * `add` creates the desk person in the verified workspace. They then create a MIYO account with that exact
 * address, confirm it, turn on authenticator codes on /account, and sign in again with the code.
 * Hosted: run with BETA_DATABASE_URL set and the Postgres client generated (see docs/PILOT_OPERATIONS.md).
 */
import { PrismaClient } from '@prisma/client'
import { STAFF_ROLES, type StaffRole } from '../src/lib/desk-roles'

const db = new PrismaClient(
  process.env.BETA_DATABASE_URL ? { datasourceUrl: process.env.BETA_DATABASE_URL } : undefined,
)
const [cmd, email, a, b] = process.argv.slice(2)
const addr = email?.trim().toLowerCase()
const role = (cmd === 'add' ? b : a) as StaffRole

async function main() {
  if (cmd === 'list') {
    const rows = await db.user.findMany({
      where: { workspace: 'LIVE', role: 'ADMIN' },
      select: { email: true, fullName: true, staffRole: true, status: true, authUserId: true },
    })
    for (const r of rows)
      console.log(
        `${r.email}\t${r.staffRole}\t${r.status}\t${r.authUserId ? 'signed in' : 'not yet claimed'}`,
      )
    return
  }
  if (!addr || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr)) throw new Error('Give an email address.')
  if (cmd === 'add') {
    if (!a?.trim()) throw new Error('Give a full name.')
    if (!STAFF_ROLES.includes(role)) throw new Error(`Role must be one of ${STAFF_ROLES.join(', ')}.`)
    const u = await db.user.create({
      data: {
        workspace: 'LIVE',
        email: addr,
        fullName: a.trim(),
        role: 'ADMIN',
        staffRole: role,
        onboardingStep: 'DONE',
      },
    })
    console.log(`Added ${u.email} as ${role}.`)
  } else if (cmd === 'role') {
    if (!STAFF_ROLES.includes(role)) throw new Error(`Role must be one of ${STAFF_ROLES.join(', ')}.`)
    await db.user.update({
      where: { workspace_email: { workspace: 'LIVE', email: addr }, role: 'ADMIN' },
      data: { staffRole: role },
    })
    console.log(`${addr} is now ${role}.`)
  } else if (cmd === 'suspend') {
    const u = await db.user.update({
      where: { workspace_email: { workspace: 'LIVE', email: addr }, role: 'ADMIN' },
      data: { status: 'SUSPENDED' },
    })
    if (u.authUserId) await db.authSession.deleteMany({ where: { userId: u.authUserId } })
    console.log(`${addr} is suspended and signed out everywhere.`)
  } else throw new Error('Commands: add, role, suspend, list.')
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
