import { newPage, test, expect, resetDb, loginAs, shot, db, ids, isMobile } from './fixtures'

test.describe.configure({ timeout: 240_000 })
test.beforeAll(async ({ request }) => resetDb(request))

test('Omar reviews the S1 shortlist: interview Faisal, pass on Ravi with a reason', async ({ page }, ti) => {
  await loginAs(page, 'rec-omar')
  const s1 = await db.selectRequest.findFirstOrThrow({ where: { role: { ref: 'MG-0108' } } })
  const before = (await (await page.request.get('/api/billing/unlocks')).json()).data.total
  await page.goto(`/r/select/${s1.id}`)
  await expect(
    page.getByText('MIYO SELECT · Shortlist for Logistics Operations Supervisor', { exact: false }),
  ).toBeVisible()
  for (const n of ['Imran Shaikh', 'Faisal Qureshi', 'Joseph Mathew', 'Ravi Pillai'])
    await expect(page.getByRole('heading', { name: n })).toBeVisible()
  await expect(page.getByText('Schedules 85 trucks a day across two emirates')).toBeVisible()
  await shot(page, ti, 'recruiter', '03-select-shortlist')
  const ravi = page
    .getByTestId('shortlist-card')
    .filter({ has: page.getByRole('heading', { name: 'Ravi Pillai' }) })
  await ravi.getByRole('button', { name: 'Pass' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Pass' }).click()
  await expect(
    page.getByRole('dialog').getByText('Give a reason so the desk can improve the next shortlist.'),
  ).toBeVisible()
  await page.getByRole('dialog').getByLabel('Reason').fill('Needs a visa; we need someone this month.')
  await page.getByRole('dialog').getByRole('button', { name: 'Pass' }).click()
  await expect(page.getByText('Passed: Needs a visa; we need someone this month.')).toBeVisible()
  // The pass reloads the page; wait for hydration before the next click.
  await page.waitForLoadState('networkidle')
  const faisal = page
    .getByTestId('shortlist-card')
    .filter({ has: page.getByRole('heading', { name: 'Faisal Qureshi' }) })
  await faisal.getByRole('button', { name: 'Interview' }).click()
  await page.waitForURL(/\/r\/matches\//)
  const m = await db.match.findFirstOrThrow({
    where: { role: { ref: 'MG-0108' }, candidate: { firstName: 'Faisal' } },
  })
  expect(m.source).toBe('SELECT')
  expect(m.status).toBe('ACTIVE')
  expect((await (await page.request.get('/api/billing/unlocks')).json()).data.total).toBe(before)
})

test('Kavya pays for Select on MG-0103 by UPI; MG-0102 is already with the desk', async ({ page }, ti) => {
  const { role } = await ids()
  await loginAs(page, 'rec-kavya')
  const dup = await page.request.post('/api/select', {
    data: { roleId: await role('MG-0102'), brief: { mustHaves: [], interviewAvailability: [] } },
  })
  expect(dup.status()).toBe(409)
  expect((await dup.json()).error.code).toBe('SELECT_ALREADY_ACTIVE')
  await page.goto('/r/select')
  await page.getByRole('button', { name: 'Write a Select brief' }).click()
  const dlg = page.getByRole('dialog', { name: 'Ask MIYO to shortlist this role' })
  await expect(dlg).toContainText(
    '₹25,000 + 18% GST per role. Shortlist of 3–5 interested candidates within 7 days.',
  )
  await dlg.getByLabel('Role').selectOption(await role('MG-0103'))
  await dlg.getByLabel('Mon 10:00').check()
  await dlg.getByLabel('Ideal background').fill('Retail or payments analyst in Hyderabad.')
  await shot(page, ti, 'recruiter', '01-select-form')
  await dlg.getByRole('button', { name: 'Pay ₹29,500' }).click()
  await page.waitForURL(/\/checkout\//)
  await page.getByRole('tab', { name: 'UPI' }).click()
  await page.getByLabel('UPI ID').fill('success@miyo')
  await page.getByRole('button', { name: 'Pay ₹29,500' }).click()
  await expect(page.getByText('Waiting for approval in your UPI app')).toBeVisible()
  await expect(page.getByText('Paid ₹29,500 (₹25,000 + ₹4,500 GST).', { exact: false })).toBeVisible({
    timeout: 15_000,
  })
  const req = await db.selectRequest.findFirstOrThrow({ where: { role: { ref: 'MG-0103' } } })
  expect(req.status).toBe('SUBMITTED')
  expect(Math.round((req.dueAt!.getTime() - Date.now()) / 864e5)).toBe(7)
  await page.goto(`/r/select/${req.id}`)
  await shot(page, ti, 'recruiter', '02-select-tracker')
})

test('Divya builds the S2 shortlist; 2 entries cannot publish, 3 can', async ({ page }, ti) => {
  test.skip(isMobile(ti), 'Desk editor runs on desktop only')
  const s2 = await db.selectRequest.findFirstOrThrow({ where: { role: { ref: 'MG-0102' } } })
  await loginAs(page, 'admin-divya')
  await page.goto(`/admin/select/${s2.id}`)
  await page.getByLabel('Minimum fit').fill('0')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const add = page.getByRole('button', { name: 'Add to shortlist' })
  await add.first().click()
  await page.waitForLoadState('networkidle')
  await page.getByLabel('Minimum fit').fill('0')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('button', { name: 'Add to shortlist' }).first().click()
  await page.waitForLoadState('networkidle')
  const fill = async (i: number) => {
    const card = page.getByTestId('entry-editor').nth(i)
    await page.waitForTimeout(800)
    await card
      .getByLabel('Why we picked them')
      .fill('Runs AWS platforms at scale and cut cloud spend with numbers to show.')
    await card.getByLabel('Strength 1').fill('AWS cost control')
    await card.getByLabel('Candidate confirmed interest').check()
    await expect(card.getByLabel('Why we picked them')).toHaveValue(/Runs AWS/)
    await card.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByRole('status').filter({ hasText: /saved\.$/ })).toBeVisible()
  }
  await fill(0)
  await fill(1)
  await page.getByRole('button', { name: 'Publish shortlist' }).click()
  await expect(
    page.getByText(/SHORTLIST_INCOMPLETE: A shortlist needs 3 to 5 candidates\. This one has 2\./),
  ).toBeVisible()
  await page.getByLabel('Minimum fit').fill('0')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('button', { name: 'Add to shortlist' }).first().click()
  await page.waitForLoadState('networkidle')
  await fill(2)
  await shot(page, ti, 'admin', '04-admin-select-editor')
  await page.getByRole('button', { name: 'Publish shortlist' }).click()
  await expect(page.getByText('Shortlist published. The company is notified.')).toBeVisible()
  expect((await db.selectRequest.findUniqueOrThrow({ where: { id: s2.id } })).status).toBe('SHORTLIST_READY')
  const kavya = await db.user.findUniqueOrThrow({ where: { seedKey: 'rec-kavya' } })
  expect(await db.notification.count({ where: { userId: kavya.id, kind: 'SELECT_SHORTLIST_READY' } })).toBe(1)
  void newPage
})
