import { test, expect, shot } from './fixtures'

test('public pages load with noindex and brand fonts and colours', async ({ page, request }, ti) => {
  for (const p of ['/', '/pricing', '/login']) {
    const r = await request.get(p)
    expect(r.status()).toBe(200)
    expect(r.headers()['x-robots-tag']).toBe('noindex, nofollow')
  }
  await page.goto('/')
  expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Manrope')
  expect(await page.locator('body').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('DM Sans')
  // The faces are really loaded, not just named in the stack.
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.fonts.check('700 32px "Manrope Variable"'))).toBe(true)
  expect(await page.evaluate(() => document.fonts.check('400 16px "DM Sans Variable"', '₹ AED'))).toBe(true)
  const colour = (name: string) =>
    page
      .getByRole('link', { name })
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundColor)
  expect(await colour('Start a hiring brief')).toBe('rgb(255, 206, 80)')
  await shot(page, ti, 'public', '01-landing')
  await page.goto('/pricing')
  await expect(page.getByTestId('price-GROWTH')).toHaveText('₹12,500')
  await expect(page.getByTestId('price-SELECT')).toHaveText('₹25,000')
  await shot(page, ti, 'public', '02-pricing-inr')
  await page.getByRole('radio', { name: 'AED' }).click()
  await expect(page.getByTestId('price-GROWTH')).toHaveText('AED 549')
  await expect(page.getByTestId('price-TEAM')).toHaveText('AED 1,849')
  await expect(page.getByTestId('price-SELECT')).toHaveText('AED 1,099')
  await shot(page, ti, 'public', '03-pricing-aed')
  await page.goto('/login')
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  await shot(page, ti, 'public', '04-login')
})

test('the sample deck: 17 people, free undo, keyboard, and a shortlist at the end', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const deck = page.getByTestId('landing-deck')
  const card = page.getByTestId('landing-deck-card')
  const name = card.getByRole('heading')
  await expect(name).toHaveText('Ananya R.')
  await deck.getByRole('button', { name: 'Pass' }).click()
  await expect(name).toHaveText('Mohammed A.')
  await deck.getByRole('button', { name: 'Undo' }).click()
  await expect(name).toHaveText('Ananya R.')
  await deck.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('landing-deck-said')).toContainText('Shortlisted Ananya R. Next: Mohammed A.')
  const seen = new Set<string>(['Ananya R.'])
  const portraits = new Set<string>()
  for (let i = 0; i < 16; i++) {
    seen.add((await name.textContent())!)
    const img = card.locator('img')
    await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0)
    portraits.add((await img.getAttribute('src'))!)
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(30)
  }
  expect(seen.size).toBe(17)
  expect(portraits.size).toBe(16)
  expect(seen.has('Neha G.')).toBe(false)
  const end = page.getByTestId('landing-deck-end')
  await expect(end).toContainText('You shortlisted 1')
  await end.getByRole('button', { name: 'Start again' }).click()
  await expect(name).toHaveText('Ananya R.')
})

test('a short drag, a vertical scroll and a tap decide nothing; a long drag does', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const card = page.getByTestId('landing-deck-card')
  const name = card.getByRole('heading')
  await card.scrollIntoViewIfNeeded()
  const box = (await card.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + 90
  const drag = async (dx: number, dy: number) => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 12 })
    await page.waitForTimeout(120)
    await page.mouse.up()
    await page.waitForTimeout(350)
  }
  await drag(box.width * 0.15, 0)
  await drag(10, 140)
  await page.mouse.click(x, y)
  await expect(name).toHaveText('Ananya R.')
  await drag(box.width * 0.5, 0)
  await expect(name).toHaveText('Mohammed A.')
})

test('each first click goes where the person meant to go', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Start a hiring brief' }).first().click()
  await expect(page).toHaveURL(/\/login\?next=\/r\/select/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in to write a hiring brief')
  await page.getByTestId('quick-login-rec-kavya').click()
  await expect(page).toHaveURL('http://localhost:3000/r/select')
  await page.context().clearCookies()
  await page.goto('/')
  await page.getByRole('link', { name: 'Record a 60-second pitch for free' }).click()
  await page.getByTestId('quick-login-cand-neha').click()
  await expect(page).toHaveURL('http://localhost:3000/c/pitch')
  // A candidate who follows an employer link stays a candidate.
  await page.goto('/login?next=/r/select')
  await expect(page).toHaveURL(/\/c\/home$/)
})
