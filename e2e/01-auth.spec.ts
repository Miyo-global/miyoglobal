import { test, expect, resetDb, loginAs, shot, db } from './fixtures'

test.beforeAll(async ({ request }) => resetDb(request))

const CARDS: [string, RegExp, string][] = [
  ['cand-ananya', /\/c\/home$/, 'Ananya Rao'],
  ['cand-mohammed', /\/c\/home$/, 'Mohammed Aslam'],
  ['cand-neha', /\/c\/home$/, 'Neha Gupta'],
  ['cand-sameer', /\/onboarding$/, 'Sameer Patel'],
  ['rec-kavya', /\/r\/home$/, 'Kavya Reddy'],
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

test('unknown email creates a candidate account; free mail cannot create a company', async ({ page }, ti) => {
  const email = `new.person.${ti.project.name}@mail.example`
  await db.user.deleteMany({ where: { email } })
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('No demo account uses that email.')).toBeVisible()
  await shot(page, ti, 'public', '02-unknown-email')
  await page.getByRole('button', { name: 'Create a candidate account' }).click()
  await page.getByLabel('Full name').fill('New Person')
  await page.getByRole('button', { name: 'Create candidate account' }).click()
  await expect(page).toHaveURL(/\/onboarding$/)
  await page.context().clearCookies()
  await page.goto('/login')
  await page.getByLabel('Email').fill('x@gmail.com')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Create a company account' }).click()
  await page.getByLabel('Full name').fill('X Person')
  await page.getByRole('button', { name: 'Create company account' }).click()
  await expect(page.getByText('Company accounts need a work email, like name@yourcompany.com.')).toBeVisible()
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
