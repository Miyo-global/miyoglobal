import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/app/globals.css', 'utf8')
const rgb = (name: string) => {
  const m = css.match(new RegExp(`--${name}: (\\d+) (\\d+) (\\d+);`))
  if (!m) throw new Error(`token --${name} is missing`)
  return m.slice(1).map(Number)
}
const lum = (c: number[]) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const ratio = (a: string, b: string) => {
  const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/** Measured from the real token values, so a colour change that hurts legibility fails here. */
describe('token contrast', () => {
  const text: [string, string][] = [
    ['primary', 'surface'],
    ['on-primary', 'primary'],
    ['on-surface', 'surface-container'],
    ['text-secondary', 'surface'],
    ['text-secondary', 'surface-container'],
    ['success-text', 'surface-card'],
    ['success-text', 'surface'],
    ['danger-text', 'surface-card'],
    ['danger-text', 'danger-container'],
    ['warning-text', 'surface-card'],
    ['on-success-container', 'success-container'],
    ['on-warning-container', 'warning-container'],
    ['on-danger-container', 'danger-container'],
    ['on-info-container', 'info-container'],
    ['on-gold-container', 'gold-container'],
    ['outline-strong', 'primary'],
    ['outline-strong', 'deep-navy'],
    ['brand-gold', 'primary'],
    ['brand-gold', 'deep-navy'],
  ]
  it.each(text)('text %s on %s is at least 4.5:1', (a, b) => expect(ratio(a, b)).toBeGreaterThanOrEqual(4.5))

  const edges: [string, string][] = [
    ['field', 'surface-card'],
    ['field', 'surface'],
    ['navy-600', 'surface'],
    ['navy-600', 'surface-card'],
    ['gold-300', 'primary'],
  ]
  it.each(edges)('control edge %s on %s is at least 3:1', (a, b) =>
    expect(ratio(a, b)).toBeGreaterThanOrEqual(3),
  )
})
