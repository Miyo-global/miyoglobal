import { disposableReason } from './disposable'
import { getSetting } from './settings'

/** Real time, plus the demo offset on a throwaway local database. A hosted build always uses real time. */
export async function now(): Promise<Date> {
  if (disposableReason()) return new Date()
  const offsetHours = Number((await getSetting('demo_clock_offset_hours')) || 0)
  return new Date(Date.now() + offsetHours * 3600_000)
}

export const addHours = (d: Date, h: number) => new Date(d.getTime() + h * 3600_000)
export const addDays = (d: Date, n: number) => addHours(d, n * 24)
export const addMinutes = (d: Date, m: number) => new Date(d.getTime() + m * 60_000)
