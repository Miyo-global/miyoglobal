import { formatInTimeZone } from 'date-fns-tz'

export type Zone = { tz: string; label: string }
export const IST: Zone = { tz: 'Asia/Kolkata', label: 'IST' }
export const GST: Zone = { tz: 'Asia/Dubai', label: 'GST' }

export function zoneFor(country?: string | null): Zone {
  return country === 'AE' ? GST : IST
}

const d = (x: Date | string | number) => (x instanceof Date ? x : new Date(x))

export function formatTime(x: Date | string | number, zone: Zone = IST): string {
  return `${formatInTimeZone(d(x), zone.tz, 'HH:mm')} ${zone.label}`
}
export function formatDate(x: Date | string | number, zone: Zone = IST): string {
  return formatInTimeZone(d(x), zone.tz, 'd MMM yyyy')
}
export function formatDateTime(x: Date | string | number, zone: Zone = IST): string {
  return `${formatInTimeZone(d(x), zone.tz, 'd MMM, HH:mm')} ${zone.label}`
}
export function formatDateTimeLong(x: Date | string | number, zone: Zone = IST): string {
  return `${formatInTimeZone(d(x), zone.tz, 'd MMM yyyy, HH:mm')} ${zone.label}`
}
export function formatSlot(x: Date | string | number, zone: Zone = IST): string {
  return `${formatInTimeZone(d(x), zone.tz, 'EEE d MMM, HH:mm')} ${zone.label}`
}
export function formatDualTime(x: Date | string | number, primary: Zone, secondary?: Zone): string {
  const main = formatSlot(x, primary)
  if (!secondary || secondary.tz === primary.tz) return main
  return `${main} (${formatTime(x, secondary)})`
}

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
