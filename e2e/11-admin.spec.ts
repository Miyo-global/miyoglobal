import { test, expect, resetDb, loginAs, shot, db, isMobile } from './fixtures'

test.describe.configure({ timeout: 240_000 })
test.beforeAll(async ({ request }) => resetDb(request))
test.beforeEach(async ({}, ti) => test.skip(isMobile(ti), 'Admin console runs on desktop only'))

const PAGES: [string, string, string][] = [
  ['/admin', 'Operational command centre', '01-home'],
  ['/admin/analytics', 'Marketplace analytics', '02-analytics'],
  ['/admin/pitches', 'Pitch review queue', '03-pitches'],
  ['/admin/verification', 'Company verification', '04-verification'],
  ['/admin/assessments', 'Flagged assessments and review requests', '05-assessments'],
  ['/admin/select', 'MIYO Select', '06-select'],
  ['/admin/reports', 'Moderation and report queue', '07-reports'],
  ['/admin/certificates', 'Candidate certificate review', '08-certificates'],
  ['/admin/users', 'User directory', '09-users'],
  ['/admin/companies', 'Company directory', '10-companies'],
  ['/admin/roles', 'Marketplace roles', '11-roles'],
  ['/admin/payments', 'Payments and bank transfers', '12-payments'],
  ['/admin/webhooks', 'ATS webhooks', '13-webhooks'],
  ['/admin/plans', 'Subscription and unlock pricing', '14-plans'],
  ['/admin/audit', 'Audit log', '15-audit'],
  ['/admin/settings', 'System settings', '17-settings'],
]

test('every admin page loads with data', async ({ page }, ti) => {
  await loginAs(page, 'admin-divya')
  for (const [path, heading, name] of PAGES) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await shot(page, ti, 'admin', name)
  }
  await page.goto('/admin')
  await expect(page.getByTestId('queue-pitches')).toContainText('1')
  await expect(page.getByTestId('queue-verification')).toContainText('1')
  await page.goto('/admin/analytics')
  await expect(page.getByText('Includes generated sample history')).toBeVisible()
  await expect(page.getByRole('img', { name: /chart/ })).toHaveCount(8)
  const dl = page.waitForEvent('download')
  await page.getByRole('link', { name: 'CSV' }).first().click()
  expect((await dl).suggestedFilename()).toMatch(/^miyo-requests-30d\.csv$/)
  const co = await db.company.findFirstOrThrow({ where: { logoMonogram: 'NS' } })
  await page.goto(`/admin/companies/${co.id}`)
  await shot(page, ti, 'admin', '16-company-detail')
})

test('suspend a candidate, they cannot sign in, then reactivate', async ({ page, browser }) => {
  const zoya = await db.user.findUniqueOrThrow({ where: { seedKey: 'cand-zoya' } })
  await loginAs(page, 'admin-divya')
  await page.goto(`/admin/users/${zoya.id}`)
  await page.getByRole('button', { name: 'Suspend' }).click()
  await page.getByRole('dialog').getByLabel('Reason').fill('Test of the suspend flow.')
  await page.getByRole('dialog').getByRole('button', { name: 'Suspend' }).click()
  await expect(page.getByText('Zoya Merchant is suspended.')).toBeVisible()
  const other = await browser.newPage()
  await other.goto('/login')
  await other.getByLabel('Email').fill(zoya.email)
  await other.getByRole('button', { name: 'Continue' }).click()
  await expect(
    other.getByText('This account is paused by the MIYO desk. Write to beta@miyoglobal.com.'),
  ).toBeVisible()
  await other.close()
  await page.getByRole('button', { name: 'Reactivate' }).click()
  await page.getByRole('dialog').getByLabel('Reason').fill('Back to normal.')
  await page.getByRole('dialog').getByRole('button', { name: 'Reactivate' }).click()
  await expect(page.getByText('Zoya Merchant is active again.')).toBeVisible()
})

test('a ledger adjustment needs a note and lands in the audit log', async ({ page }) => {
  const co = await db.company.findFirstOrThrow({ where: { logoMonogram: 'KF' } })
  await loginAs(page, 'admin-divya')
  await page.goto(`/admin/companies/${co.id}`)
  await page.getByRole('button', { name: 'Adjust unlocks' }).click()
  const dlg = page.getByRole('dialog')
  await dlg.getByLabel('Change (+ or -)').fill('3')
  await dlg.getByRole('button', { name: 'Adjust unlocks' }).click()
  await expect(dlg.getByText('A note is required for every ledger adjustment.')).toBeVisible()
  await dlg.getByLabel('Note (required)').fill('Goodwill for a failed payment.')
  await dlg.getByRole('button', { name: 'Adjust unlocks' }).click()
  await expect(page.getByText('Ledger adjusted.')).toBeVisible()
  await page.goto('/admin/audit?action=ledger')
  await expect(page.getByText('ledger.adjust')).toBeVisible()
})

test('demo clock buttons move the displayed time', async ({ page }) => {
  await loginAs(page, 'admin-divya')
  await page.goto('/admin/settings')
  const before = await page.getByTestId('demo-time').innerText()
  await page.getByRole('button', { name: '+49 h' }).click()
  await expect(page.getByTestId('demo-time')).not.toHaveText(before)
  await expect(page.getByText('Offset 49 h')).toBeVisible()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.getByText('Offset 0 h')).toBeVisible()
})
