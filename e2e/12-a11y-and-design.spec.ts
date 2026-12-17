import type { Page } from '@playwright/test'
import { test, expect, resetDb, loginAs, shot, expectNoA11yViolations, ids, isMobile, db } from './fixtures'

test.describe.configure({ timeout: 300_000 })
test.beforeAll(async ({ request }) => resetDb(request))

const BANNED = [
  'seamless',
  'seamlessly',
  'effortless',
  'unlock the power',
  'unlock your potential',
  'revolutionize',
  'revolutionary',
  'game-changer',
  'game-changing',
  'cutting-edge',
  'next-gen',
  'supercharge',
  'elevate',
  'empower',
  'leverage',
  'delve',
  'harness',
  'journey',
  'magic',
  'magical',
  'ai-powered',
  'powered by ai',
  'smart matching',
  'world-class',
  'best-in-class',
  'robust',
  'oops',
  'whoops',
  "let's get started!",
  'welcome aboard',
  "in today's fast-paced world",
]

async function designChecks(page: Page) {
  const text = (await page.locator('body').innerText()).toLowerCase().replace(/my journey/g, '')
  for (const w of BANNED)
    expect(
      new RegExp(`(^|[^a-z-])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^a-z-])`).test(text),
      `banned word "${w}"`,
    ).toBe(false)
  expect(
    /\p{Extended_Pictographic}/u.test(await page.locator('body').innerText()),
    'emoji in page text',
  ).toBe(false)
  const gradients = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((e) => getComputedStyle(e).backgroundImage.includes('gradient'))
      .filter((e) => !(e.getAttribute('aria-hidden') === 'true' && e.parentElement?.querySelector('video')))
      .map((e) => e.className.toString().slice(0, 80)),
  )
  expect(gradients).toEqual([])
}

test('key pages have no serious axe violations and follow the design rules', async ({ page }) => {
  const { role, match } = await ids()
  const visit = async (who: string, paths: string[]) => {
    await page.context().clearCookies()
    if (who !== 'none') await loginAs(page, who)
    for (const p of paths) {
      await page.goto(p)
      await page.waitForLoadState('networkidle')
      await expectNoA11yViolations(page)
      await designChecks(page)
    }
  }
  await visit('none', ['/login', '/', '/pricing'])
  await visit('cand-ananya', [
    '/c/home',
    '/c/profile',
    '/c/assessments',
    `/c/matches/${await match('MG-0101', 'Ananya')}`,
  ])
  await visit('cand-imran', ['/c/select', '/c/roles'])
  await visit('cand-sameer', ['/onboarding'])
  await visit('rec-kavya', [
    '/r/roles',
    '/r/roles/new',
    `/r/deck/${await role('MG-0101')}`,
    `/r/matches/${await match('MG-0101', 'Ananya')}`,
    '/r/billing',
    '/r/select',
  ])
  const s1 = await db.selectRequest.findFirstOrThrow({ where: { role: { ref: 'MG-0108' } } })
  await visit('rec-omar', [`/r/select/${s1.id}`])
  const r = await page.request.post('/api/billing/checkout', {
    data: { purpose: 'EXTRA_UNLOCKS', quantity: 1 },
  })
  await page.goto((await r.json()).data.url)
  await expectNoA11yViolations(page)
  await visit('admin-divya', ['/admin', '/admin/verification', '/admin/select', `/admin/select/${s1.id}`])
})

test('the recorder passes axe once the camera is on', async ({ page }) => {
  await loginAs(page, 'cand-neha')
  await page.goto('/c/pitch')
  await expectNoA11yViolations(page)
})

test('keyboard-only deck and confirm sheet', async ({ page }, ti) => {
  test.skip(isMobile(ti), 'Keyboard run on desktop')
  const { role } = await ids()
  await loginAs(page, 'rec-kavya')
  await page.goto(`/r/deck/${await role('MG-0101')}`)
  await page.locator('h1').click()
  const card = page.getByTestId('swipe-card')
  const first = await card.getAttribute('data-candidate')
  await page.keyboard.press('ArrowRight')
  await expect(card).not.toHaveAttribute('data-candidate', first!)
  await page.keyboard.press('Enter')
  const dlg = page.getByRole('dialog', { name: 'Request an introduction' })
  await expect(dlg).toBeVisible()
  // A second Enter must never spend an unlock.
  await expect(dlg.getByRole('button', { name: 'Send request' })).not.toBeFocused()
  await expect(dlg).toContainText('1 unlock. You have')
  await page.keyboard.press('Escape')
  await expect(dlg).toHaveCount(0)
})

test('reduced motion: no rotation while dragging', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { role } = await ids()
  await loginAs(page, 'rec-kavya')
  await page.goto(`/r/deck/${await role('MG-0101')}`)
  const card = page.getByTestId('swipe-card')
  await expect(card).toBeVisible()
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + 60)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + 60, { steps: 4 })
  const transform = await card.evaluate((e) => getComputedStyle(e).transform)
  expect(transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)').toBe(true)
  await page.mouse.up()
})

test('decision buttons stay inside their card on small phones', async ({ page }) => {
  const { role } = await ids()
  await page.setViewportSize({ width: 320, height: 700 })
  const fits = async (card: string, labels: string[]) => {
    for (const name of labels) {
      const b = page.locator(card).getByRole('button', { name, exact: true })
      await expect(b).toBeVisible()
      const cut = await b.evaluate((e) => {
        const r = e.getBoundingClientRect()
        const c = e.closest('article, [data-testid="landing-deck"], main')!.getBoundingClientRect()
        return Math.max(0, r.right - c.right, c.left - r.left, e.scrollWidth - e.clientWidth)
      })
      expect(cut, name).toBeLessThanOrEqual(1)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    )
  }
  await page.goto('/')
  await fits('[data-testid="landing-deck"]', ['Pass', 'Undo', 'Shortlist'])
  await loginAs(page, 'rec-kavya')
  await page.goto(`/r/deck/${await role('MG-0101')}`)
  await fits('[data-testid="swipe-card"]', ['Pass', 'Undo', 'Shortlist'])
  await page.context().clearCookies()
  await loginAs(page, 'cand-vikram')
  await page.goto('/c/roles')
  await fits('main', ['Not for me', 'Undo', 'Interested'])
})

test('component gallery renders every component', async ({ page }, ti) => {
  await page.goto('/dev/components')
  await expect(page.getByRole('heading', { name: 'MIYO Global component library' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await designChecks(page)
  if (!isMobile(ti))
    await page.screenshot({ path: 'qa/screenshots/desktop/system/components.png', fullPage: true })
  else await shot(page, ti, 'system', 'components')
})
