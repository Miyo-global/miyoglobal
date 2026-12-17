import { test, expect, loginAs } from './fixtures'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

// Screens changed for the paid pilot, at the narrowest phone to a wide desktop. Fails on sideways scrolling.
const WIDTHS = [320, 390, 768, 1024, 1280, 1920]
const SCREENS: [string, string | null, string][] = [
  ['privacy', null, '/legal/privacy'],
  ['terms', null, '/legal/terms'],
  ['profile', 'cand-ananya', '/c/profile'],
  ['settings', 'cand-ananya', '/c/settings'],
  ['desk-overview', 'admin-divya', '/admin'],
  ['desk-emails', 'admin-divya', '/admin/emails'],
  ['desk-privacy', 'admin-divya', '/admin/privacy'],
  ['desk-analytics', 'admin-divya', '/admin/analytics'],
]

test('pilot screens fit every width', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'One pass per engine sets its own widths')
  test.setTimeout(240_000)
  let who: string | null = null
  for (const [name, user, url] of SCREENS) {
    if (user && user !== who) {
      await page.context().clearCookies()
      await loginAs(page, user)
      who = user
    }
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 })
      await page.goto(url)
      await page.waitForLoadState('networkidle').catch(() => {})
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        `${name} at ${w}`,
      ).toBeLessThanOrEqual(1)
      const dir = path.join(
        'qa',
        'screenshots',
        'pilot',
        `${info.project.name}-${page.context().browser()?.browserType().name()}`,
      )
      mkdirSync(dir, { recursive: true })
      await page.screenshot({ path: path.join(dir, `${name}-${w}.png`), fullPage: true })
    }
  }
})
