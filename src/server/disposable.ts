/**
 * Fail-closed guard for anything that wipes or time-travels data: seed, reset, demo clock and test setup.
 * Only a local SQLite file or a Postgres server on this machine counts as disposable.
 */
export function disposableReason(env: Record<string, string | undefined> = process.env): string | null {
  // The Vercel build seeds its own bundled SQLite copy, which is not shared with anyone.
  const shared = env.BETA_DATABASE_URL
  if (env.VERCEL && !env.MIYO_BUILD) return 'this is a hosted server'
  if (!env.MIYO_BUILD && ['beta', 'staging', 'production'].includes(env.NEXT_PUBLIC_ENV ?? ''))
    return `NEXT_PUBLIC_ENV is ${env.NEXT_PUBLIC_ENV}`
  const url = shared || env.DATABASE_URL || 'file:./dev.db'
  if (url.startsWith('file:')) return null
  try {
    const host = new URL(url).hostname
    return ['localhost', '127.0.0.1', '[::1]'].includes(host) ? null : 'the database is not on this machine'
  } catch {
    return 'the database address could not be read'
  }
}

export function assertDisposable(action: string) {
  const reason = disposableReason()
  if (reason) throw new Error(`Refusing to ${action}: ${reason}.`)
}
