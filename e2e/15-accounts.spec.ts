import type { Page } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { test, expect, expectNoA11yViolations, db, shot } from './fixtures'

test.describe.configure({ timeout: 120_000 })
test.beforeEach(async () => {
  await db.authRateLimit.deleteMany()
})

const SINK = 'storage/mail-sink.jsonl'
const code = async (to: string, n: number) => {
  const mails = () =>
    existsSync(SINK)
      ? readFileSync(SINK, 'utf8')
          .trim()
          .split('\n')
          .map((l) => JSON.parse(l) as { to: string; text: string })
          // Codes only: a verified person also gets service email, such as the welcome note.
          .filter((m) => m.to === to && /code is \d+/.test(m.text))
      : []
  await expect.poll(() => mails().length).toBe(n)
  return mails()
    .at(-1)!
    .text.match(/code is (\d+)/)![1]
}
const PASSWORD = 'four quiet green lamps'

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

test('sign up, confirm, choose, reset in another browser, old session ends', async ({
  page,
  browser,
}, ti) => {
  const email = `person.${ti.project.name}.${Date.now()}@mailbox.example`
  await page.goto('/login')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeDisabled()
  await expect(page.getByText('X sign-in is not connected on this beta yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Create an account' }).click()
  await page.getByLabel('Full name').fill('Test Person')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible()
  await page.getByLabel('8-digit code').fill('00000000')
  await page.getByRole('button', { name: 'Confirm email' }).click()
  await expect(page.getByText('That code is not right.')).toBeVisible()
  await page.getByLabel('8-digit code').fill(await code(email, 1))
  await page.getByRole('button', { name: 'Confirm email' }).click()
  await expect(page).toHaveURL(/\/account$/)
  await expectNoA11yViolations(page)
  await shot(page, ti, 'account', '01-account')
  await page.getByRole('button', { name: 'I am hiring' }).click()
  await expect(page).toHaveURL(/\/onboarding/)

  // A verified person is real and separate: never a sample row, never inside the sample or desk areas.
  expect(await db.user.findFirstOrThrow({ where: { email } })).toMatchObject({
    workspace: 'LIVE',
    seedKey: null,
    role: 'RECRUITER',
  })
  for (const path of ['/r/home', '/c/home', '/admin']) {
    await page.goto(path)
    await expect(page).not.toHaveURL(new RegExp(`${path}$`))
  }
  for (const path of ['/api/admin/users', '/api/candidate/me'])
    expect((await page.request.get(path)).status()).toBe(403)

  const other = await (await browser.newContext()).newPage()
  await other.goto('/login')
  await other.getByRole('button', { name: 'Forgot password?' }).click()
  await other.getByLabel('Email address').fill(email)
  await other.getByRole('button', { name: 'Send me a code' }).click()
  await other.getByLabel('8-digit code').fill(await code(email, 2))
  await other.getByLabel('New password', { exact: true }).fill('a different long phrase')
  await other.getByRole('button', { name: 'Save new password' }).click()
  await expect(other.getByText('Your password is changed')).toBeVisible()
  await page.goto('/account')
  await expect(page).toHaveURL(/\/login$/)
  await signIn(other, email, PASSWORD)
  await expect(other.getByText('That email and password do not match.')).toBeVisible()
  await signIn(other, email, 'a different long phrase')
  await expect(other).toHaveURL(/\/onboarding/)
  await other.goto('/account')
  await other.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(other).toHaveURL(/\/login$/)
  await other.close()
})

test('a write from another site is refused', async ({ request }) => {
  const headers = { origin: 'https://evil.example' }
  const r = await request.post('/api/auth/quick-login', { headers, data: { seedKey: 'cand-ananya' } })
  expect(r.status()).toBe(403)
})
