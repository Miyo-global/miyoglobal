const warned = new Set<string>()

export function pick<T>(
  name: string,
  envVar: string,
  mock: T,
  real: Record<string, { keyVar: string; make?: () => T }> = {},
): T {
  const choice = (process.env[envVar] || 'mock').toLowerCase()
  if (choice === 'mock' || choice === 'local' || choice === 'inapp') return mock
  const r = real[choice]
  const hasKey = r && process.env[r.keyVar]
  if (r?.make && hasKey) return r.make()
  if (!warned.has(name)) {
    warned.add(name)
    console.warn(
      `[adapters] ${name}: ${envVar}=${choice} is not available in this build or its key is missing. Using mock.`,
    )
  }
  return mock
}

export function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
