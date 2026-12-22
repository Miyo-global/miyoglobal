import type { Page } from '@playwright/test'
import { test, expect, resetDb, loginAs, shot, db, isMobile, expectNoA11yViolations } from './fixtures'

test.beforeEach(async ({ request }) => resetDb(request))

const next = (page: Page) => page.getByRole('button', { name: 'Continue' }).click()
const question = (page: Page, name: string) =>
  expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
const pick = (page: Page, group: string, name: string) =>
  page.getByRole('group', { name: group }).getByRole('radio', { name, exact: true }).check()
const profile = () =>
  db.candidateProfile.findFirst({ where: { firstName: 'Sameer' }, include: { skills: true } })

async function fillWork(page: Page) {
  await page.getByLabel('Current title').fill('Frontend Developer')
  await page.getByLabel('Role family').selectOption('ENGINEERING')
  await page.getByLabel('Years of experience').fill('3')
}

async function toSkills(page: Page) {
  await loginAs(page, 'cand-sameer')
  await next(page)
  await fillWork(page)
  await next(page)
  await page.getByLabel('City', { exact: true }).fill('Ahmedabad')
  await pick(page, 'Country', 'India')
  await pick(page, 'Open to work in', 'India')
  await next(page)
  await question(page, 'Which skills do you use at work?')
}

test('Sameer completes onboarding and lands on the recorder', async ({ page }, ti) => {
  await loginAs(page, 'cand-sameer')
  await expect(page.getByText('Step 1 of 6 · Name')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(0)
  await shot(page, ti, 'candidate', '01-name')
  await page.getByLabel('First name').fill('')
  await next(page)
  await expect(page.getByText('Enter your first name.')).toBeVisible()
  await expect(page.getByLabel('First name')).toBeFocused()
  await shot(page, ti, 'candidate', '02-name-errors')
  await page.getByLabel('First name').fill('Sameer')
  await page.getByLabel('First name').press('Enter')

  await expect(page.getByText('Step 2 of 6 · Work')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What work do you do?' })).toBeFocused()
  await next(page)
  await expect(page.getByText('Enter your current job title.')).toBeVisible()
  await expect(page.getByText('Pick the area you work in.')).toBeVisible()
  await expect(page.getByText('Enter your years of experience.')).toBeVisible()
  await fillWork(page)
  await next(page)

  await expect(page.getByText('Step 3 of 6 · Location')).toBeVisible()
  await next(page)
  await expect(page.getByText('Enter the city you live in.')).toBeVisible()
  await expect(page.getByText('Pick India or the UAE.')).toBeVisible()
  await expect(page.getByText('Pick where you are open to work.')).toBeVisible()
  await page.getByLabel('City', { exact: true }).fill('Ahmedabad')
  await pick(page, 'Country', 'India')
  await pick(page, 'Open to work in', 'UAE')
  await expect(
    page.getByText(
      "You'll see roles in India and the UAE, plus remote roles from anywhere. Roles in India stay in your list because you live there.",
    ),
  ).toBeVisible()
  await pick(page, 'Open to work in', 'India')
  await expect(page.getByText("You'll see roles in India, plus remote roles from anywhere.")).toBeVisible()
  await shot(page, ti, 'candidate', '03-location')
  expect(await profile()).toBeNull()
  await next(page)

  await expect(page.getByText('Step 4 of 6 · Skills')).toBeVisible()
  expect((await profile())?.city).toBe('Ahmedabad')
  await page.reload()
  await expect(page.getByText('Step 4 of 6 · Skills')).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('City', { exact: true })).toHaveValue('Ahmedabad')
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('Current title')).toHaveValue('Frontend Developer')
  await next(page)
  await next(page)
  await next(page)
  await expect(page.getByText('Pick at least one skill so companies can find you.')).toBeVisible()
  await page.getByLabel('Find a skill').fill('React')
  await page
    .getByRole('button', { name: /^React/ })
    .first()
    .click()
  await page.getByRole('group', { name: 'React', exact: true }).getByLabel('Level').selectOption('4')
  await expect(page.getByText(/^React has an exam you can take later\./)).toBeVisible()
  await shot(page, ti, 'candidate', '04-skills')
  await next(page)

  await expect(page.getByText('Step 5 of 6 · Pay')).toBeVisible()
  await next(page)
  await expect(page.getByText('Enter your expected pay.')).toBeVisible()
  await page.getByLabel('Expected pay').fill('900')
  await next(page)
  await expect(
    page.getByText('Check this number. Pay is per year in lakh for INR, per month for AED.'),
  ).toBeVisible()
  await page.getByLabel('Expected pay').fill('14')
  await shot(page, ti, 'candidate', '05-pay')
  await next(page)

  await expect(page.getByText('Step 6 of 6 · Availability')).toBeVisible()
  await page.getByRole('button', { name: 'Finish and record my pitch' }).click()
  await expect(page.getByText('Pick a notice period.')).toBeVisible()
  await expect(page.getByText('Pick at least one way of working.')).toBeVisible()
  await pick(page, 'Notice period', '30 days')
  await page.getByLabel('Hybrid').check()
  await shot(page, ti, 'candidate', '06-availability')
  await page.reload()
  await expect(page.getByText('Step 6 of 6 · Availability')).toBeVisible()
  await expect(page.getByLabel('Hybrid')).toBeChecked()
  await page.getByRole('button', { name: 'Finish and record my pitch' }).click()
  await expect(page).toHaveURL(/\/c\/pitch$/)
  await expect(page.getByText('Profile saved. Next: your 60-second pitch.')).toBeVisible()
  await shot(page, ti, 'candidate', '07-landed-pitch')
  const p = (await profile())!
  expect(p.expectedPayMinor).toBe(14 * 100_000 * 100)
  expect(p.noticePeriodDays).toBe(30)
  expect(p.workModes).toEqual(['HYBRID'])
  expect(p.skills.map((s) => s.level)).toEqual([4])
  const kept = await page.evaluate(() =>
    [...Object.keys(sessionStorage), ...Object.keys(localStorage)].filter((k) => k.includes('onboarding')),
  )
  expect(kept).toEqual([])
})

test('save and exit keeps what the server accepts and names what it cannot', async ({ page }) => {
  await loginAs(page, 'cand-sameer')
  await next(page)
  await page.getByLabel('Current title').fill('Frontend Developer')
  await page.getByRole('button', { name: 'Save and exit' }).click()
  const dialog = page.getByRole('dialog', { name: "Some answers can't be saved yet" })
  await expect(dialog).toContainText(
    'Your name, work and location are saved together. To save them, add or fix: role family, years of experience, city, country, where you are open to work.',
  )
  await expect(dialog).not.toContainText('Your earlier answers are saved.')
  await dialog.getByRole('button', { name: 'Keep going' }).click()
  await fillWork(page)
  await next(page)
  await page.getByLabel('City', { exact: true }).fill('Ahmedabad')
  await pick(page, 'Country', 'India')
  await pick(page, 'Open to work in', 'Both')
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.waitForURL(/\/c\/home$/)
  expect((await profile())?.openToCountries).toEqual(['IN', 'AE'])

  await page.getByRole('link', { name: 'Finish profile' }).click()
  await next(page)
  await question(page, 'Which skills do you use at work?')
  await page.getByRole('button', { name: 'React', exact: true }).click()
  await next(page)
  await expect(page.getByText(/^Because you're open to the UAE, some roles may pay in AED\./)).toBeVisible()
  await page.getByLabel('Expected pay').fill('14')
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await expect(dialog).toContainText('add or fix: notice period, work modes.')
  await expect(dialog).toContainText('Your earlier answers are saved.')
  await dialog.getByRole('button', { name: 'Exit anyway' }).click()
  await page.waitForURL(/\/c\/home$/)
  expect((await profile())?.skills).toHaveLength(1)
  expect(await page.evaluate(() => Object.values(localStorage).join())).not.toContain('payAmount')
  await page.goto('/onboarding')
  await expect(page.getByLabel('Expected pay')).toHaveValue('14')
  await page.getByRole('button', { name: 'Switch persona' }).click()
  await expect(page).toHaveURL(/\/login$/)
  expect(
    await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.includes('onboarding'))),
  ).toEqual([])
})

test('the brief shows what companies see and jumps to any answer', async ({ page }, ti) => {
  await toSkills(page)
  await expectNoA11yViolations(page)
  await page.getByRole('button', { name: 'React', exact: true }).click()
  await next(page)
  await page.getByLabel('Expected pay').fill('14')
  await next(page)
  await question(page, 'When could you start, and how do you want to work?')
  if (isMobile(ti)) await page.getByText('What companies will see').first().click()
  const brief = isMobile(ti)
    ? page.locator('details')
    : page.getByRole('complementary', { name: 'Your brief' })
  for (const t of ['Sameer P.', 'Frontend Developer', '3 years', 'Ahmedabad', 'React'])
    await expect(brief.getByText(t, { exact: true })).toBeVisible()
  await expect(brief.getByText('Shown as a band until you accept a match')).toBeVisible()
  await expect(brief).not.toContainText('14')
  await expect(brief).not.toContainText('Patel')
  await expect(brief).toContainText('roles in India, plus remote roles from anywhere.')

  await brief.getByRole('button', { name: 'Edit city' }).click()
  await page.getByLabel('City', { exact: true }).fill('Pune')
  await page.getByRole('button', { name: 'Update and return' }).click()
  await question(page, 'When could you start, and how do you want to work?')
  expect((await profile())?.city).toBe('Pune')
})

test('a server validation error opens the screen that holds the field', async ({ page }) => {
  await loginAs(page, 'cand-sameer')
  await page.route('**/api/onboarding/candidate/1', (r) =>
    r.fulfill({
      status: 422,
      json: {
        error: {
          code: 'VALIDATION',
          message: 'x',
          fields: { currentTitle: 'Enter your current job title.' },
        },
      },
    }),
  )
  await next(page)
  await fillWork(page)
  await next(page)
  await page.getByLabel('City', { exact: true }).fill('Ahmedabad')
  await pick(page, 'Country', 'India')
  await pick(page, 'Open to work in', 'India')
  await next(page)
  await question(page, 'What work do you do?')
  await expect(page.getByText('Enter your current job title.')).toBeVisible()
  await expect(page.getByLabel('Current title')).toBeFocused()
})
