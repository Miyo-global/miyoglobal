import { PrismaClient } from '@prisma/client'
import { SHARED_DB, serverlessDatabaseUrl } from './runtime'

const g = globalThis as unknown as { prisma?: PrismaClient }
const datasourceUrl = serverlessDatabaseUrl()
export const db = g.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined)
if (process.env.NODE_ENV !== 'production') g.prisma = db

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
 * Locks one row until the surrounding transaction ends (Postgres). SQLite already runs one write
 * transaction at a time, so there it is a no-op.
 */
export async function lockRow(tx: Tx, table: 'Company', id: string) {
  if (!SHARED_DB) return
  if (table === 'Company') await tx.$queryRaw`SELECT id FROM "Company" WHERE id = ${id} FOR UPDATE`
}
