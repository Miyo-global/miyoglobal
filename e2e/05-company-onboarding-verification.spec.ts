import { newPage, test, expect, resetDb, loginAs, shot, db, isMobile } from './fixtures'

test.describe.configure({ timeout: 180_000 })
test.beforeAll(async ({ request }) => resetDb(request))

test('Fatima creates Dunecrest and auto-passes with RAK DAO', async ({ page }, ti) => {
  await loginAs(page, 'rec-fatima')
  await expect(page.getByText('Company domain: dunecrest.example (from your email)')).toBeVisible()
  await page.getByLabel('Company name candidates see').fill('Dunecrest Technologies')
  await page.getByLabel('Legal name').fill('Dunecrest Technologies FZ-LLC')
  await page.getByLabel('Country').selectOption('AE')
  await page.getByLabel('Type of company').selectOption('UAE_FREE_ZONE')
  await page.getByLabel('City').fill('Ras Al Khaimah')
  await page.getByLabel('Your job title').fill('Founder')
  await shot(page, ti, 'recruiter', '01-company-setup')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Start verification' }).click()
  await page.waitForURL(/\/r\/company\/verify$/)
  const c = await db.company.findUniqueOrThrow({
    where: { domain: 'dunecrest.example' },
    include: { subscription: { include: { plan: true } } },
  })
  expect(c.entityType).toBe('UAE_FREE_ZONE')
  expect(c.billingCurrency).toBe('AED')
  expect(c.subscription?.plan.code).toBe('FREE')
  await shot(page, ti, 'recruiter', '02-verify-intro')
  await page.getByRole('button', { name: 'Enter registration details' }).click()
  await page.getByLabel('Licence number').fill('RAKDAO-0072291')
  await page.getByLabel('Free-zone authority').selectOption('RAK DAO')
  await shot(page, ti, 'recruiter', '03-form-uae')
  await page.getByRole('button', { name: 'Run checks' }).click()
  await expect(page.getByText('Checking…').first()).toBeVisible()
  await shot(page, ti, 'recruiter', '05-checks-running')
  await expect(page.getByText('Score 45 of 100')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Verified. Your Verified badge is live on every role.')).toBeVisible()
  await shot(page, ti, 'recruiter', '06-checks-passed')
  const after = await db.company.findUniqueOrThrow({ where: { domain: 'dunecrest.example' } })
  expect(after.verificationStatus).toBe('VERIFIED')
  expect(after.trustTier).toBe('VERIFIED')
  await page.goto('/r/home')
  await expect(page.getByTestId('unlocks-remaining')).toHaveText('5')
})

test('a cancelled GSTIN goes to manual review; a short GSTIN shows the exact error', async ({
  page,
  request,
}, ti) => {
  const email = `owner.${ti.project.name}@cancelledtraders.example`
  await db.user.deleteMany({ where: { email } })
  await db.company.deleteMany({ where: { domain: 'cancelledtraders.example' } })
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Create a company account' }).click()
  await page.getByLabel('Full name').fill('Test Owner')
  await page.getByRole('button', { name: 'Create company account' }).click()
  await page.waitForURL(/\/onboarding$/)
  await page.getByLabel('Company name candidates see').fill('Cancelled Traders')
  await page.getByLabel('Legal name').fill('Test Cancelled Traders Private Limited')
  await page.getByLabel('City').fill('Mumbai')
  await page.getByLabel('Your job title').fill('Owner')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Start verification' }).click()
  await page.getByRole('button', { name: 'Enter registration details' }).click()
  await page.getByLabel('GSTIN').fill('27AAACX0000X1Z')
  await page.getByLabel('CIN').fill('U74999MH2010PTC000002')
  await page.getByRole('button', { name: 'Run checks' }).click()
  await expect(
    page
      .getByText('A GSTIN has 15 characters: 2-digit state code, 10-character PAN, 3 more. You entered 14.')
      .first(),
  ).toBeVisible()
  await shot(page, ti, 'recruiter', '04-form-india')
  await page.getByLabel('GSTIN').fill('27AAACX0000X1Z5')
  await page.getByRole('button', { name: 'Run checks' }).click()
  await expect(page.getByText('A MIYO reviewer is checking your registration')).toBeVisible({
    timeout: 20_000,
  })
  await expect(page.getByText('The GST register shows this GSTIN as cancelled.')).toBeVisible()
  await shot(page, ti, 'recruiter', '07-manual-review')
  void request
})

test('a second account on a taken domain sees the join banner', async ({ page }, ti) => {
  const email = `test.${ti.project.name}@northbridgesystems.example`
  await db.user.deleteMany({ where: { email } })
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Create a company account' }).click()
  await page.getByLabel('Full name').fill('Test Person')
  await page.getByRole('button', { name: 'Create company account' }).click()
  await expect(
    page.getByText(
      'Northbridge Systems already uses northbridgesystems.example. Ask Kavya Reddy to add you, or request to join.',
    ),
  ).toBeVisible()
})

test('Rahul in manual review; Divya approves; Rahul publishes MG-0109', async ({ page, browser }, ti) => {
  await loginAs(page, 'rec-rahul')
  await expect(
    page.getByText("The legal name on your GSTIN doesn't match the name you entered.").first(),
  ).toBeVisible()
  const role = await db.role.findUniqueOrThrow({ where: { ref: 'MG-0109' } })
  await page.goto(`/r/roles/${role.id}/edit`)
  await expect(page.getByRole('button', { name: 'Publish role' })).toBeDisabled()
  test.skip(isMobile(ti), 'Admin approval runs on desktop only')
  const desk = await newPage(browser)
  await loginAs(desk, 'admin-divya')
  await desk.goto('/admin/verification')
  await shot(desk, ti, 'admin', '08-admin-queue')
  await desk.getByRole('link', { name: 'Open case for Halvorsen Health Technologies India' }).click()
  await expect(desk.getByText('Entered vs registry')).toBeVisible()
  await shot(desk, ti, 'admin', '09-admin-case')
  await desk.getByLabel('Approve as').selectOption('VERIFIED')
  await desk.getByRole('button', { name: 'Approve as Verified' }).click()
  await expect(desk.getByText('Company approved.')).toBeVisible()
  await desk.close()
  await page.goto('/r/home')
  await expect(page.getByText("The legal name on your GSTIN doesn't match")).toHaveCount(0)
  await page.goto(`/r/roles/${role.id}/edit`)
  await page.getByRole('button', { name: 'Publish role' }).click()
  await page.waitForURL(new RegExp(`/r/roles/${role.id}$`))
  expect((await db.role.findUniqueOrThrow({ where: { id: role.id } })).status).toBe('OPEN')
})

test('request-info path with a PDF returns the case to the queue', async ({ page, browser }, ti) => {
  test.skip(isMobile(ti), 'Desk actions run on desktop only')
  const kf = await db.company.findFirstOrThrow({ where: { logoMonogram: 'KF' } })
  const vc = await db.verificationCase.findFirstOrThrow({ where: { companyId: kf.id } })
  await db.verificationCase.update({ where: { id: vc.id }, data: { status: 'MANUAL_REVIEW' } })
  const desk = await newPage(browser)
  await loginAs(desk, 'admin-divya')
  await desk.goto(`/admin/verification/${vc.id}`)
  await desk.getByLabel('Message to the company').fill('Please upload your GST certificate.')
  await desk.getByRole('button', { name: 'Request info' }).click()
  await expect(desk.getByText('Information requested.')).toBeVisible()
  await loginAs(page, 'rec-sneha')
  await page.goto('/r/company/verify')
  await expect(page.getByText('Please upload your GST certificate.').first()).toBeVisible()
  await page.getByTestId('verification-document').setInputFiles({
    name: 'gst-certificate.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 demo certificate'),
  })
  await page.getByRole('button', { name: 'Upload' }).click()
  await expect(page.getByText('Document uploaded.')).toBeVisible()
  await page.getByRole('button', { name: 'Update details' }).click()
  await page.getByRole('button', { name: 'Run checks' }).click()
  await expect(page.getByText('Score 70 of 100')).toBeVisible({ timeout: 20_000 })
  const next = await db.verificationCase.findUniqueOrThrow({ where: { id: vc.id } })
  expect(next.status).toBe('MANUAL_REVIEW')
  expect(next.documents).toEqual([expect.objectContaining({ name: 'gst-certificate.pdf' })])
  await desk.goto('/admin/verification')
  await expect(desk.getByRole('link', { name: 'Kesari Fintech' })).toBeVisible()
  await desk.close()
})
