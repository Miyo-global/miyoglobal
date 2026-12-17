import { PrismaClient } from '@prisma/client'
import { SHARED_DB, serverlessDatabaseUrl } from './runtime'
import { currentWorkspace, type Workspace } from './workspace'

const g = globalThis as unknown as { prisma?: PrismaClient }
const datasourceUrl = serverlessDatabaseUrl()

/** Unfenced client. Only for health checks, fixture maintenance and the verified-account store. */
export const rawDb = g.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined)
if (process.env.NODE_ENV !== 'production') g.prisma = rawDb

/**
 * Workspace fences. Every fixture person carries a `seedKey`; accounts that testers typed in before verified
 * accounts existed do not, so they count as legacy and sit in no workspace at all. Verified people are
 * `workspace: 'LIVE'` and never have a seedKey. The whole app (desk included) reads and writes through `db`,
 * which adds the filters of the request's workspace (see workspace.ts). They apply to the model being queried:
 * an `include` that lists people needs `where: { user: peopleOf(ws) }` of its own (use `demoUser` in DEMO-only code).
 */
export const demoUser = { seedKey: { not: null } }
export const liveUser = { workspace: 'LIVE', seedKey: null }
export const peopleOf = (w: Workspace) => (w === 'LIVE' ? liveUser : demoUser)
/** The people filter of the current request, for nested includes. */
export const people = async () => peopleOf(await currentWorkspace())

function rules(person: object, w: Workspace): Record<string, object> {
  const company = { members: { some: { user: person } } }
  const candidate = { user: person }
  const match = { company, candidate }
  const own = { workspace: w }
  return {
    User: person,
    CandidateProfile: candidate,
    Pitch: { candidate },
    Certificate: { candidate },
    Assessment: { candidate },
    Company: company,
    Role: { company },
    VerificationCase: { company },
    Payment: { company },
    Invoice: { payment: { company } },
    CheckoutSession: { company },
    Subscription: { company },
    UnlockLedger: { company },
    SelectRequest: { company },
    ExternalPayment: { request: { company } },
    PaymentRequest: { request: { company } },
    Match: match,
    Message: { match },
    Interview: { match },
    PipelineEvent: { match },
    MatchNote: { match },
    OutboundWebhook: { match },
    CompanyMember: { user: person },
    Swipe: { candidate },
    ShareLink: { candidate },
    BlockedCompany: { candidate },
    SelectCandidate: { candidate },
    SelectPermission: { candidate },
    AuditLog: { actor: person },
    Notification: { user: person },
    DataRequest: { user: person },
    Event: own,
    Report: own,
    EmailDelivery: own,
  }
}
export const FENCES: Record<Workspace, Record<string, object>> = {
  DEMO: rules(demoUser, 'DEMO'),
  LIVE: rules(liveUser, 'LIVE'),
}
/** Kept for the tests and fixture code written against the demo fence. */
export const DEMO_FENCE = FENCES.DEMO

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
  'upsert',
  'delete',
  'deleteMany',
])
/** Rows that carry their workspace themselves get it stamped on every create, whatever the caller passed. */
const STAMPED = new Set(['User', 'Event', 'Report', 'EmailDelivery'])

function stamp(model: string, data: unknown, w: Workspace): unknown {
  if (!STAMPED.has(model) || !data || typeof data !== 'object') return data
  if (Array.isArray(data)) return data.map((d): unknown => stamp(model, d, w))
  const d: Record<string, unknown> = { ...(data as Record<string, unknown>), workspace: w }
  if (model === 'User' && w === 'LIVE') {
    if (d.seedKey) throw new Error('A verified person never has a seedKey.')
    d.seedKey = null
  }
  return d
}

export function fence(client: PrismaClient, fixed?: Workspace) {
  return client.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const w = fixed ?? (await currentWorkspace())
          let a = (args ?? {}) as Record<string, unknown> & { where?: { AND?: object | object[] } }
          if (operation === 'create' || operation === 'createMany' || operation === 'createManyAndReturn')
            a = { ...a, data: stamp(model, a.data, w) }
          if (operation === 'upsert') a = { ...a, create: stamp(model, a.create, w) }
          const rule = FENCES[w][model]
          if (!rule || !FENCED_OPS.has(operation)) return query(a as typeof args)
          const and = a.where?.AND
          const list = and === undefined ? [] : Array.isArray(and) ? and : [and]
          return query({ ...a, where: { ...a.where, AND: [...list, rule] } } as typeof args)
        },
      },
    },
  }) as unknown as PrismaClient
}

/** Follows the request's workspace. */
export const db = fence(rawDb)
/** Always the sample workspace: public pages that show the sample people, fixtures. */
export const demoDb = fence(rawDb, 'DEMO')
/** Always the verified workspace: verified-account plumbing that runs before an app session exists. */
export const liveDb = fence(rawDb, 'LIVE')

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
