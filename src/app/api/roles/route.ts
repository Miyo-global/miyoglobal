import { db } from '@/server/db'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { createRole, roleCounts } from '@/server/services/roles'
import { RoleInput } from '@/lib/schemas/role'

export const GET = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const sp = new URL(req.url).searchParams
  const status = sp.get('status')
  const q = sp.get('q')?.trim()
  const roles = await db.role.findMany({
    where: {
      companyId: ctx.company.id,
      ...(status ? { status } : {}),
      ...(q ? { OR: [{ title: { contains: q } }, { ref: { contains: q.toUpperCase() } }] } : {}),
    },
    orderBy: { ref: 'asc' },
  })
  return ok(await Promise.all(roles.map(async (r) => ({ ...r, counts: await roleCounts(r.id) }))))
})

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const r = await createRole(ctx, u.id, await body(req, RoleInput))
  return ok({ id: r.id, ref: r.ref }, 201)
})
