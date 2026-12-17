import { disposableReason } from './disposable'
import { getSetting } from './settings'
import { currentWorkspace } from './workspace'

/**
 * Real time, plus the demo offset on a throwaway local database. A hosted build, and the verified workspace
 * anywhere, always use real time.
 */
export async function now(): Promise<Date> {
  if (disposableReason() || (await currentWorkspace()) === 'LIVE') return new Date()
  const offsetHours = Number((await getSetting('demo_clock_offset_hours')) || 0)
  return new Date(Date.now() + offsetHours * 3600_000)
}

export const addHours = (d: Date, h: number) => new Date(d.getTime() + h * 3600_000)
export const addDays = (d: Date, n: number) => addHours(d, n * 24)
export const addMinutes = (d: Date, m: number) => new Date(d.getTime() + m * 60_000)
