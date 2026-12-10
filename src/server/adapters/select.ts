const warned = new Set<string>()

/**
 * Adapter factory helper (TECH_STACK §4). Returns the mock unless a real provider is selected
 * and its key is present. This beta ships no real providers, so a selected one logs once and falls back.
 */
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
