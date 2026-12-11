import { NextResponse } from 'next/server'
import { db } from '@/server/db'

export const dynamic = 'force-dynamic'

/** Liveness for deploy checks: app is up and the database answers. No data beyond counts. */
export async function GET() {
  let database = 'ok'
  try {
    await db.plan.count()
  } catch {
    database = 'error'
  }
  return NextResponse.json(
    {
      status: database === 'ok' ? 'ok' : 'degraded',
      env: process.env.NEXT_PUBLIC_ENV ?? 'local',
      commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7),
      database,
      payments: 'mock',
    },
    { status: database === 'ok' ? 200 : 503 },
  )
}
