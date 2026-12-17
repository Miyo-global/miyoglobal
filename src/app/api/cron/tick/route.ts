import { NextResponse, type NextRequest } from 'next/server'
import { inWorkspace } from '@/server/workspace'
import { flush } from '@/server/email'
import { remindDeadlines, sweepSelect } from '@/server/services/select'

/**
 * Scheduled work (vercel.json crons): sends waiting and failed emails, reminds the desk of deadlines and
 * closes stale shortlists, in both workspaces. Needs CRON_SECRET, which Vercel sends as a bearer token.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Not allowed.' } }, { status: 403 })
  const out: Record<string, unknown> = {}
  for (const w of ['DEMO', 'LIVE'] as const)
    out[w] = await inWorkspace(w, async () => {
      await sweepSelect()
      return { reminders: await remindDeadlines() }
    })
  out.email = await flush()
  return NextResponse.json({ data: out })
}
