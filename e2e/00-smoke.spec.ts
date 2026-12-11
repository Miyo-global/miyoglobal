import { test, expect, shot } from './fixtures'

test('public pages load with noindex and brand fonts and colours', async ({ page, request }, ti) => {
  for (const p of ['/', '/pricing', '/login']) {
    const r = await request.get(p)
    expect(r.status()).toBe(200)
    expect(r.headers()['x-robots-tag']).toBe('noindex, nofollow')
  }
  await page.goto('/')
  expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Source Serif 4')
  expect(await page.locator('body').evaluate((e) => getComputedStyle(e).fontFamily)).toContain(
    'IBM Plex Sans',
  )
  expect(
    await page
      .getByRole('link', { name: 'Start hiring' })
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundColor),
  ).toBe('rgb(11, 25, 47)')
  expect(
    await page
      .getByRole('link', { name: 'Explore MIYO Select' })
      .evaluate((e) => getComputedStyle(e).backgroundColor),
  ).toBe('rgb(224, 180, 88)')
  expect(
    await page
      .locator('.font-mono')
      .first()
      .evaluate((e) => getComputedStyle(e).fontFamily),
  ).toContain('IBM Plex Mono')
  await shot(page, ti, 'public', '01-landing')
  await page.goto('/pricing')
  await expect(page.getByTestId('price-GROWTH')).toHaveText('₹12,500')
  await shot(page, ti, 'public', '02-pricing-inr')
  await page.getByRole('radio', { name: 'AED' }).click()
  await expect(page.getByTestId('price-GROWTH')).toHaveText('AED 549')
  await expect(page.getByTestId('price-TEAM')).toHaveText('AED 1,849')
  await shot(page, ti, 'public', '03-pricing-aed')
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Sign in to the MIYO beta' })).toBeVisible()
  await shot(page, ti, 'public', '04-login')
})
