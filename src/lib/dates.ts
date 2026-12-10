import { formatInTimeZone } from 'date-fns-tz'

export type Zone = { tz: string; label: string }
export const IST: Zone = { tz: 'Asia/Kolkata', label: 'IST' }
export const GST: Zone = { tz: 'Asia/Dubai', label: 'GST' }

export function zoneFor(country?: string | null): Zone {
  return country === 'AE' ? GST : IST
}

const d = (x: Date | string | number) => (x instanceof Date ? x : new Date(x))

/** "14:20 IST" */
export function formatTime(x: Date | string | number, zone: Zone = IST): string {
  return `${formatInTimeZone(d(x), zone.tz, 'HH:mm')} ${zone.label}`
}
/** "10 Dec 2026" */
export function formatDate(x: Date | string | number, zone: Zone = IST): string {
  return formatInTimeZone(d(x), zone.tz, 'd MMM yyyy')
}
/** "12 Dec, 14:20 IST" */
export function formatDateTime(x: Date | string | number, zone: Zone = IST): string {
  return `${formatInTimeZone(d(x), zone.tz, 'd MMM, HH:mm')} ${zone.label}`
}
/** "12 Dec 2026, 14:20 IST" */
export function formatDateTimeLong(x: Date | string | number, zone: Zone = IST): string {
  return `${formatInTimeZone(d(x), zone.tz, 'd MMM yyyy, HH:mm')} ${zone.label}`
}
/** "Fri 12 Dec, 15:30 IST" */
export function formatSlot(x: Date | string | number, zone: Zone = IST): string {
  return `${formatInTimeZone(d(x), zone.tz, 'EEE d MMM, HH:mm')} ${zone.label}`
}
/** "15:30 IST (14:00 GST)" when the two zones differ. */
export function formatDualTime(x: Date | string | number, primary: Zone, secondary?: Zone): string {
  const main = formatSlot(x, primary)
  if (!secondary || secondary.tz === primary.tz) return main
  return `${main} (${formatTime(x, secondary)})`
}

/** "38h 12m", "12m 05s" under an hour, "Expired" at or below 0. */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return 'Expired'
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h >= 1) return `${h}h ${m.toString().padStart(2, '0')}m`
  return `${m}m ${s.toString().padStart(2, '0')}s`
}

export function monthKey(x: Date): string {
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}`
}

export function relativeAge(ms: number): string {
  const h = Math.floor(ms / 3600000)
  if (h < 1) return `${Math.max(1, Math.floor(ms / 60000))} min ago`
  if (h < 48) return `${h} h ago`
  return `${Math.floor(h / 24)} days ago`
}
