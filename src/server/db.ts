import { PrismaClient } from '@prisma/client'
import { SHARED_DB, serverlessDatabaseUrl } from './runtime'

const g = globalThis as unknown as { prisma?: PrismaClient }
const datasourceUrl = serverlessDatabaseUrl()

/** Unfenced client. Only for health checks, fixture maintenance and the verified-account store. */
export const rawDb = g.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined)
if (process.env.NODE_ENV !== 'production') g.prisma = rawDb

/**
 * Demo workspace fence. Every fixture person carries a `seedKey`; accounts that testers typed in before
 * this release do not, so they count as legacy. The whole demo app (desk included) reads and writes
 * through `db`, which adds these filters. They apply to the model being queried: an `include` that lists
 * people needs `where: { user: demoUser }` of its own.
 */
export const demoUser = { seedKey: { not: null } }
const demoCompany = { members: { some: { user: demoUser } } }
const demoCandidate = { user: demoUser }
const demoMatch = { company: demoCompany, candidate: demoCandidate }
export const DEMO_FENCE: Record<string, object> = {
  User: demoUser,
  CandidateProfile: demoCandidate,
  Pitch: { candidate: demoCandidate },
  Certificate: { candidate: demoCandidate },
  Assessment: { candidate: demoCandidate },
  Company: demoCompany,
  Role: { company: demoCompany },
  VerificationCase: { company: demoCompany },
  Payment: { company: demoCompany },
  SelectRequest: { company: demoCompany },
  Match: demoMatch,
  Message: { match: demoMatch },
  Interview: { match: demoMatch },
  OutboundWebhook: { match: demoMatch },
  CompanyMember: { user: demoUser },
  Swipe: { candidate: demoCandidate },
  ShareLink: { candidate: demoCandidate },
  SelectCandidate: { candidate: demoCandidate },
  SelectPermission: { candidate: demoCandidate },
  AuditLog: { actor: demoUser },
}
const FENCED_OPS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
  'update',
  'updateMany',
  'delete',
  'deleteMany',
])

export function fence(client: PrismaClient) {
  return client.$extends({
    query: {
      $allModels: {
        $allOperations({ model, operation, args, query }) {
          const rule = DEMO_FENCE[model]
          if (!rule || !FENCED_OPS.has(operation)) return query(args)
          const a = (args ?? {}) as { where?: { AND?: object | object[] } }
          const and = a.where?.AND
          const list = and === undefined ? [] : Array.isArray(and) ? and : [and]
          return query({ ...a, where: { ...a.where, AND: [...list, rule] } } as typeof args)
        },
      },
    },
  }) as unknown as PrismaClient
}

export const db = fence(rawDb)

export type Tx = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'>

export function json<T>(v: unknown, fallback: T): T {
  if (v === null || v === undefined) return fallback
  if (typeof v === 'string') {
    try {
      return JSON.parse(v) as T
    } catch {
      return fallback
    }
  }
  return v as T
}

/** Case-insensitive "contains" filter: SQLite matches ASCII case-insensitively already; Postgres needs mode. */
export function ci(q: string) {
  return (SHARED_DB ? { contains: q, mode: 'insensitive' } : { contains: q }) as { contains: string }
}

/**
 * Makes everyone else who wants this company's lock wait until the surrounding transaction ends. Postgres
 * locks the row; SQLite has one writer at a time, so a write that changes nothing takes that single slot.
 */
export async function lockRow(tx: Tx, table: 'Company', id: string) {
  if (table !== 'Company') return
  if (SHARED_DB) await tx.$queryRaw`SELECT id FROM "Company" WHERE id = ${id} FOR UPDATE`
  else await tx.$executeRaw`UPDATE "Company" SET id = id WHERE id = ${id}`
}
