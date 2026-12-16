import { test, expect, resetDb, loginAs, shot } from './fixtures'

test.beforeAll(async ({ request }) => resetDb(request))

const CARDS: [string, RegExp, string][] = [
  ['cand-ananya', /\/c\/home$/, 'Ananya Rao'],
  ['cand-mohammed', /\/c\/home$/, 'Mohammed Aslam'],
  ['cand-priya', /\/c\/home$/, 'Priya Sharma'],
  ['cand-aisha', /\/c\/home$/, 'Aisha Siddiqui'],
  ['cand-harini', /\/c\/home$/, 'Harini Krishnan'],
  ['cand-neha', /\/c\/home$/, 'Neha Gupta'],
  ['cand-sameer', /\/onboarding$/, 'Sameer Patel'],
  ['rec-kavya', /\/r\/home$/, 'Kavya Reddy'],
  ['rec-arjun', /\/r\/home$/, 'Arjun Mehta'],
  ['rec-sneha', /\/r\/home$/, 'Sneha Iyer'],
  ['rec-omar', /\/r\/home$/, 'Omar Al Mansoori'],
  ['rec-rahul', /\/r\/home$/, 'Rahul Deshpande'],
  ['rec-fatima', /\/onboarding$/, 'Fatima Khan'],
  ['admin-divya', /\/admin$/, 'Divya Menon'],
  ['admin-yusuf', /\/admin$/, 'Yusuf Rahman'],
]

test('every quick-login card lands on the right page with the demo banner', async ({ page }, ti) => {
  await page.goto('/login')
  await shot(page, ti, 'public', '01-login-cards')
  for (const [key, url, name] of CARDS) {
    await page.context().clearCookies()
    await loginAs(page, key)
    await expect(page).toHaveURL(url)
    await expect(page.getByTestId('demo-banner')).toBeVisible()
    await expect(page.locator('body')).toContainText(name)
  }
})

test('role guards redirect', async ({ page }) => {
  await page.goto('/c/home')
  await expect(page).toHaveURL(/\/login\?next=%2Fc%2Fhome/)
  await loginAs(page, 'cand-ananya')
  await page.goto('/r/home')
  await expect(page).toHaveURL(/\/c\/home$/)
})

test('only the 15 sample people can use the picker endpoint', async ({ request }) => {
  for (const seedKey of ['cand-vikram', 'invited-1', 'nobody'])
    expect((await request.post('/api/auth/quick-login', { data: { seedKey } })).status()).toBe(404)
  expect(
    (await request.post('/api/auth/email', { data: { email: 'ananya.rao@mail.example' } })).status(),
  ).toBe(404)
  expect((await request.post('/api/auth/signup', { data: {} })).status()).toBe(404)
})

test('logout clears the session', async ({ page }) => {
  await loginAs(page, 'rec-kavya')
  await page.getByRole('button', { name: 'Switch persona' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/r/home')
  await expect(page).toHaveURL(/\/login/)
})

for (const [who, home] of [
  ['cand-ananya', '/c/settings'],
  ['rec-kavya', '/r/home'],
  ['admin-divya', '/admin'],
] as const) {
  test(`${who} can sign out from the app itself`, async ({ page }) => {
    await loginAs(page, who)
    await page.goto(home)
    const menu = page.getByRole('button', { name: 'Open menu' })
    if (await menu.isVisible()) await menu.click()
    await page.getByRole('button', { name: 'Sign out' }).locator('visible=true').first().click()
    await expect(page).toHaveURL(/\/login$/)
    await page.goto(home)
    await expect(page).toHaveURL(/\/login/)
  })
}
