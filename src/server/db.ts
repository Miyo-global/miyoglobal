import { PrismaClient } from '@prisma/client'
import { serverlessDatabaseUrl } from './runtime'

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
