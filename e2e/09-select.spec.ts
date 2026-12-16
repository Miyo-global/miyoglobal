import { test, expect, resetDb, loginAs, shot, db, ids, isMobile, asSeeded } from './fixtures'

test.describe.configure({ timeout: 240_000 })
test.beforeAll(async ({ request }) => resetDb(request))

const s1 = () => db.selectRequest.findFirstOrThrow({ where: { role: { ref: 'MG-0108' } } })

test('Omar reads the shortlist, passes with a reason, and requests two interviews', async ({ page }, ti) => {
  await loginAs(page, 'rec-omar')
  const order = await s1()
  const balance = async () => (await (await page.request.get('/api/billing/unlocks')).json()).data.total
  const before = await balance()
  const raw = await (await page.request.get(`/api/select/${order.id}`)).text()
  for (const secret of ['Shaikh', 'Qureshi', 'Mathew', 'Pillai', '@mail.example', '+971', 'resumes/'])
    expect(raw, secret).not.toContain(secret)
  await page.goto(`/r/select/${order.id}`)
  const card = (name: string) => page.getByTestId('shortlist-card').filter({ hasText: name })
  for (const n of ['Imran S.', 'Faisal Q.', 'Joseph M.', 'Ravi P.'])
    await expect(page.getByRole('heading', { name: n })).toBeVisible()
  await expect(card('Imran S.')).toContainText('Interview booked for')
  await expect(card('Faisal Q.')).toContainText('5+ years in warehouse operations')
  await shot(page, ti, 'recruiter', '03-select-shortlist')

  await card('Ravi P.').getByRole('button', { name: 'Pass' }).click()
  const dlg = page.getByRole('dialog')
  await dlg.getByRole('button', { name: 'Pass' }).click()
  await expect(dlg.getByText('Give a reason so the desk can improve the next shortlist.')).toBeVisible()
  await dlg.getByLabel('Reason').fill('Needs a visa; we need someone this month.')
  await dlg.getByRole('button', { name: 'Pass' }).click()
  await expect(page.getByText('You passed: Needs a visa; we need someone this month.')).toBeVisible()
  await page.waitForLoadState('networkidle')

  // Joseph agreed to be shown but not yet to share his details, so he is asked first.
  await card('Joseph M.').getByRole('button', { name: 'Interview' }).click()
  await expect(dlg).toContainText('wants to be asked before sharing contact details')
  await dlg.getByRole('button', { name: 'Request interview' }).click()
  await expect(card('Joseph M.')).toContainText('Waiting for Joseph to say yes')
  await page.waitForLoadState('networkidle')

  await card('Faisal Q.').getByRole('button', { name: 'Interview' }).click()
  await dlg.getByRole('button', { name: 'Request interview' }).dblclick()
  await page.waitForURL(/\/r\/matches\//)
  const ms = await db.match.findMany({
    where: { role: { ref: 'MG-0108' }, source: 'SELECT' },
    include: { candidate: true },
  })
  expect(ms.filter((m) => m.candidate.firstName === 'Faisal').map((m) => m.status)).toEqual(['ACTIVE'])
  expect(ms.filter((m) => m.candidate.firstName === 'Joseph').map((m) => m.status)).toEqual(['REQUESTED'])
  expect(await balance()).toBe(before)
  await page.goto(`/r/select/${order.id}`)
  await expect(card('Faisal Q.')).toContainText('No time booked yet')
})

test('Faisal withdraws: card, contact details and résumé close, for a closed order too', async ({
  page,
}, ti) => {
  const order = await s1()
  const { cand } = await ids()
  const omar = await asSeeded('rec-omar')
  const faisal = await cand('Faisal')
  const resume = () => omar.get(`/api/candidate/${faisal}/resume`)
  expect((await resume()).headers()['content-type']).toBe('application/pdf')
  await loginAs(page, 'cand-faisal')
  await page.goto('/c/select')
  const box = page.getByTestId('permission-MG-0108')
  await expect(box).toContainText('pitch, screening summary, city, notice, pay fit')
  await expect(box).toContainText('full name, email, phone, LinkedIn, employer names, expected pay, résumé')
  await shot(page, ti, 'candidate', '12-introductions')
  await box.getByRole('button', { name: 'Withdraw' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Withdraw' }).click()
  await expect(box.getByText('You withdrew')).toHaveCount(2)
  expect((await resume()).status()).toBe(403)
  const read = async () => (await (await omar.get(`/api/select/${order.id}`)).json()).data.entries as object[]
  const gone = (await read())[1]
  expect(Object.keys(gone).sort()).toEqual(['available', 'decision', 'id', 'rank'])
  await db.selectRequest.update({ where: { id: order.id }, data: { status: 'CLOSED', closedAt: new Date() } })
  expect((await read())[1]).toEqual(gone)
  await db.selectRequest.update({
    where: { id: order.id },
    data: { status: 'SHORTLIST_READY', closedAt: null },
  })
  await omar.dispose()
})

test('Arjun drafts a brief, Kavya approves it and pays by UPI', async ({ page }, ti) => {
  const { role } = await ids()
  const dup = await (
    await asSeeded('rec-kavya')
  ).post('/api/select', {
    data: { roleId: await role('MG-0102'), brief: { mustHaves: ['a', 'b', 'c'] }, approved: true },
  })
  expect((await dup.json()).error.code).toBe('SELECT_ALREADY_ACTIVE')

  await loginAs(page, 'rec-arjun')
  await page.goto(`/r/select?role=${await role('MG-0103')}`)
  await page.getByLabel('Must-have 1').fill('Uses SQL every day')
  await page.getByRole('button', { name: 'Save for Kavya to approve' }).click()
  await expect(page.getByText('Draft saved. Kavya Reddy can open this page')).toBeVisible()
  expect(await db.selectRequest.count({ where: { role: { ref: 'MG-0103' } } })).toBe(0)

  await page.context().clearCookies()
  await loginAs(page, 'rec-kavya')
  await page.goto('/r/select')
  await page.getByLabel('Role').selectOption(await role('MG-0103'))
  await expect(page.getByLabel('Must-have 1')).toHaveValue('Uses SQL every day')
  await page.getByLabel('Mon 10:00').check()
  await shot(page, ti, 'recruiter', '01-select-form')
  await page.getByRole('button', { name: 'Review brief and price' }).click()
  const review = page.getByTestId('brief-review')
  await expect(review).toContainText('₹25,000 + ₹4,500 tax = ₹29,500')
  await expect(review).toContainText('we refund the full fee')
  const pay = review.getByRole('button', { name: 'Continue to test payment' })
  await expect(pay).toBeDisabled()
  await review.getByLabel('I approve this brief').check()
  await shot(page, ti, 'recruiter', '01b-select-review')
  await pay.click()
  await page.waitForURL(/\/checkout\//)
  await page.getByRole('tab', { name: 'UPI' }).click()
  await page.getByLabel('UPI ID').fill('success@miyo')
  await page.getByRole('button', { name: 'Pay ₹29,500' }).click()
  await expect(page.getByText('Paid ₹29,500 (₹25,000 + ₹4,500 GST).', { exact: false })).toBeVisible({
    timeout: 15_000,
  })
  const req = await db.selectRequest.findFirstOrThrow({ where: { role: { ref: 'MG-0103' } } })
  expect(req.status).toBe('SUBMITTED')
  expect(Math.round((req.dueAt!.getTime() - Date.now()) / 864e5)).toBe(7)
  await page.goto(`/r/select/${req.id}`)
  await expect(page.getByText('Your shortlist is due by')).toBeVisible()
  await shot(page, ti, 'recruiter', '02-select-tracker')
})

test('Divya builds a shortlist: 2 people cannot publish, 3 complete ones can', async ({ page }, ti) => {
  test.skip(isMobile(ti), 'Desk editor runs on desktop only')
  const s2 = await db.selectRequest.findFirstOrThrow({ where: { role: { ref: 'MG-0102' } } })
  await loginAs(page, 'admin-divya')
  await page.goto('/admin/select')
  await expect(page.getByText('Overdue. Deliver, or refund the fee')).toBeVisible()
  await page.goto(`/admin/select/${s2.id}`)
  const add = async (n: number) => {
    await page.getByLabel('Minimum fit').fill('0')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await page.getByRole('button', { name: 'Add to shortlist' }).first().click()
    await expect(page.getByTestId('entry-editor')).toHaveCount(n)
    await page.waitForLoadState('networkidle')
  }
  const fill = async (i: number) => {
    const card = page.getByTestId('entry-editor').nth(i)
    await card.getByRole('button', { name: 'Record an answer' }).first().click()
    const dlg = page.getByRole('dialog')
    await dlg.getByLabel('Where is it written down?').fill('Call note, 14 Dec, 16:20')
    await dlg.getByRole('button', { name: 'Record answer' }).click()
    await expect(card).toContainText('recorded by the desk (Call note, 14 Dec, 16:20)')
    await page.waitForLoadState('networkidle')
    await card
      .getByLabel('Why we picked them')
      .fill('Runs platforms at scale and cut cloud spend with numbers to show.')
    const proof = card.getByRole('group', { name: 'Evidence for each must-have' }).getByRole('textbox')
    for (let k = 0; k < (await proof.count()); k++)
      await proof.nth(k).fill('Walked through an example on the call.')
    await card.getByLabel('Strength 1').fill('Cost control')
    await card.getByLabel('Worth asking 1').fill('How big was the team?')
    await card.getByLabel('Availability and notice').fill('Free mornings. 45 days notice.')
    await card.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(
      page
        .getByRole('status')
        .filter({ hasText: /saved\.$/ })
        .first(),
    ).toBeVisible()
  }
  const publish = page.getByRole('button', { name: 'Publish shortlist' })
  await add(1)
  await fill(0)
  await add(2)
  await publish.click()
  await expect(page.getByText('A shortlist needs 3 to 5 candidates. This one has 2.')).toBeVisible()
  await add(3)
  await publish.click()
  await expect(page.getByText(/They have not been asked yet/)).toBeVisible()
  await fill(1)
  await fill(2)
  await shot(page, ti, 'admin', '04-admin-select-editor')
  await publish.click()
  await expect(page.getByText('Shortlist published. The company is notified.')).toBeVisible()
  expect((await db.selectRequest.findUniqueOrThrow({ where: { id: s2.id } })).status).toBe('SHORTLIST_READY')
  const kavya = await db.user.findUniqueOrThrow({ where: { seedKey: 'rec-kavya' } })
  expect(await db.notification.count({ where: { userId: kavya.id, kind: 'SELECT_SHORTLIST_READY' } })).toBe(1)
})
