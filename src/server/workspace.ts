import { AsyncLocalStorage } from 'node:async_hooks'
import { cookies } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { SESSION_COOKIE, verifySession } from './auth/token'

/**
 * Two workspaces share one database. DEMO holds the sample people (and, invisibly, legacy rows); LIVE holds
 * verified people. A request is LIVE only when its signed app session says so; anything else (no session, a
 * sample session, build time, scripts) is DEMO. The workspace picks the fence in db.ts, never a page.
 */
export type Workspace = 'DEMO' | 'LIVE'

const forced = new AsyncLocalStorage<Workspace>()

/**
 * Runs fn in a fixed workspace: tests, scripts and verified-account plumbing. Awaited inside, because a Prisma
 * query only runs when awaited and would otherwise leave the workspace behind.
 */
export const inWorkspace = <T>(w: Workspace, fn: () => T | PromiseLike<T>): Promise<T> =>
  forced.run(w, async () => await fn())

const seen = new Map<string, Workspace>()

export async function currentWorkspace(): Promise<Workspace> {
  const w = forced.getStore()
  if (w) return w
  let token: string | undefined
  try {
    token = (await cookies()).get(SESSION_COOKIE)?.value
  } catch (e) {
    unstable_rethrow(e) // Next's own signals (dynamic rendering) must pass through.
    return 'DEMO' // outside a request
  }
  if (!token) return 'DEMO'
  const hit = seen.get(token)
  if (hit) return hit
  const claims = await verifySession(token)
  const ws: Workspace = claims?.ws === 'LIVE' ? 'LIVE' : 'DEMO'
  // ponytail: unbounded until 500 entries, then cleared; tokens are short strings, verify is cheap anyway.
  if (claims) {
    if (seen.size > 500) seen.clear()
    seen.set(token, ws)
  }
  return ws
}
