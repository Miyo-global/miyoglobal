import { test, expect, resetDb, loginAs, shot, db, ids, isMobile, advanceClock } from './fixtures'
import { asUser } from './helpers'

test.describe.configure({ timeout: 240_000 })
test.beforeAll(async ({ request }) => resetDb(request))
test.afterAll(async ({ request }) => {
  await request.post('/api/dev/clock', { data: { reset: true } })
})

type Card = { candidateId: string; displayName: string; interested: boolean; fit: { band: string } }

test('MG-0101 deck order, exclusions and pay chips', async ({ page }, ti) => {
  const { role } = await ids()
  await loginAs(page, 'rec-kavya')
  const r = await role('MG-0101')
  const def = (await (await page.request.get(`/api/deck/${r}?limit=100`)).json()).data.cards as Card[]
  const names = def.map((c) => c.displayName)
  expect(names[0]).toBe('Harini K.')
  expect(def[0].interested).toBe(true)
  for (const absent of ['Ananya R.', 'Karthik S.', 'Deepika N.', 'Arnav B.'])
    expect(names).not.toContain(absent)
  const band = (n: string, list: Card[]) => list.find((c) => c.displayName === n)?.fit.band
  expect(band('Zoya M.', def)).toBe('STRETCH')
  expect(band('Harini K.', def)).toBe('IN_BAND')
  const all = (
    await (
      await page.request.get(
        `/api/deck/${r}?limit=100&filters=${encodeURIComponent(JSON.stringify({ bands: ['IN_BAND', 'STRETCH', 'OUT_OF_BAND'] }))}`,
      )
    ).json()
  ).data.cards as Card[]
  expect(band('Arnav B.', all)).toBe('OUT_OF_BAND')
  await page.goto(`/r/deck/${r}`)
  await expect(page.getByTestId('swipe-card')).toContainText('Harini K.')
  await expect(page.getByTestId('swipe-card')).toContainText('Interested in this role')
  await expect(page.getByTestId('pay-band-chip').first()).toHaveText('In-Band')
  await shot(page, ti, 'recruiter', isMobile(ti) ? '02-deck-mobile' : '01-deck-desktop')
  await shot(page, ti, 'recruiter', '03-card-chips')
})

test('keyboard shortcuts and undo, or drag on mobile', async ({ page }, ti) => {
  const { role } = await ids()
  await loginAs(page, 'rec-kavya')
  await page.goto(`/r/deck/${await role('MG-0101')}`)
  const card = page.getByTestId('swipe-card')
  await expect(card).toBeVisible()
  const first = await card.getAttribute('data-candidate')
  if (isMobile(ti)) {
    const box = (await card.boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 3
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let i = 1; i <= 10; i++)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + i * 20, y }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(card).not.toHaveAttribute('data-candidate', first!)
    await expect
      .poll(() => db.swipe.count({ where: { side: 'COMPANY', candidateId: first!, action: 'SHORTLIST' } }))
      .toBe(1)
    return
  }
  await page.locator('h1').click()
  await page.keyboard.press('ArrowLeft')
  await expect(card).not.toHaveAttribute('data-candidate', first!)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(card).toHaveAttribute('data-candidate', first!)
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText('Harini K. shortlisted.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(card).toHaveAttribute('data-candidate', first!)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Request an introduction' })).toBeVisible()
  await shot(page, ti, 'recruiter', '04-confirm-sheet')
  await page.keyboard.press('Escape')
})

test('instant match with Harini opens the chat', async ({ page }) => {
  const { role, cand } = await ids()
  await loginAs(page, 'rec-kavya')
  await page.goto(`/r/deck/${await role('MG-0101')}?confirm=${await cand('Harini')}`)
  const dialog = page.getByRole('dialog', { name: 'Request an introduction' })
  await expect(dialog).toContainText('agreed to share contact details')
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await page.waitForURL(/\/r\/matches\//)
  const m = await db.match.findFirstOrThrow({
    where: { role: { ref: 'MG-0101' }, candidate: { firstName: 'Harini' } },
  })
  expect(m.status).toBe('ACTIVE')
})

test('double-clicking Send request creates one match and one ledger row', async ({ page }) => {
  const { role, cand } = await ids()
  await loginAs(page, 'rec-kavya')
  const zoya = await cand('Zoya')
  await page.goto(`/r/deck/${await role('MG-0101')}?confirm=${zoya}`)
  await page
    .getByRole('dialog', { name: 'Request an introduction' })
    .getByRole('button', { name: 'Send request' })
    .dblclick()
  await expect(page.getByText(/Request sent to Zoya M\./)).toBeVisible()
  const matches = await db.match.findMany({ where: { candidateId: zoya, role: { ref: 'MG-0101' } } })
  expect(matches).toHaveLength(1)
  expect(await db.unlockLedger.count({ where: { matchId: matches[0].id } })).toBe(1)
})

test('Sneha spends her last unlock, hits the paywall, buys one and requests Harini', async ({ page }, ti) => {
  const { role, cand } = await ids()
  await loginAs(page, 'rec-sneha')
  const r = await role('MG-0104')
  const z = await page.request.post('/api/matches', { data: { roleId: r, candidateId: await cand('Zoya') } })
  expect(z.status()).toBe(201)
  await page.goto(`/r/deck/${r}`)
  await expect(page.getByTestId('unlocks-remaining')).toHaveText('0')
  await page.goto(`/r/deck/${r}?confirm=${await cand('Harini')}`)
  const pay = page.getByRole('dialog', { name: 'Out of unlocks' })
  await expect(pay).toContainText("You've used all 5 free unlocks for")
  await expect(pay).toContainText('Buy one for ₹350 or move to Growth for 50 a month.')
  await shot(page, ti, 'recruiter', '05-paywall')
  await pay.getByRole('button', { name: 'Buy 1 unlock · ₹413 incl. GST' }).click()
  await page.waitForURL(/\/r\/billing\/checkout\//)
  await page.getByLabel('Card number').fill('4242 4242 4242 4242')
  await page.getByLabel('Expiry').fill('12 / 30')
  await page.getByLabel('CVC').fill('123')
  await page.getByRole('button', { name: /^Pay ₹413/ }).click()
  await expect(page.getByText('Paid ₹413 (₹350 + ₹63 GST).', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Back to your deck' }).click()
  await page.waitForURL(/\/r\/deck\//)
  const dialog = page.getByRole('dialog', { name: 'Request an introduction' })
  await expect(dialog).toContainText('Harini K.')
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByText(/Request sent to Harini K\./)).toBeVisible()
  const bal = (await (await page.request.get('/api/billing/unlocks')).json()).data
  expect(bal.total).toBe(0)
  expect(bal.purchased).toBe(0)
})

test('Ananya accepts M2 and Sneha sees her name only after that', async ({ page, browser }, ti) => {
  const { match } = await ids()
  const m2 = await match('MG-0104', 'Ananya')
  const sneha = await asUser('rec-sneha')
  const before = (await (await sneha.get(`/api/matches/${m2}`)).json()).data
  expect(before.candidate.displayName).toBe('Ananya R.')
  expect(JSON.stringify(before)).not.toContain('ananya.rao@mail.example')
  await loginAs(page, 'cand-ananya')
  await page.goto(`/c/matches/${m2}`)
  await expect(
    page.getByText(
      /Kesari Fintech wants to talk about Full-stack Engineer \(React \+ Go\), ₹18–28 LPA, Bengaluru \(hybrid\)\. Accept by .* IST to share your name and contact\./,
    ),
  ).toBeVisible()
  await shot(page, ti, 'candidate', '07-candidate-request')
  await page.getByRole('button', { name: 'Accept and share my details' }).click()
  await expect(page.getByRole('dialog')).toContainText('Kesari Fintech will see')
  await expect(page.getByRole('dialog')).toContainText('Email, phone and LinkedIn')
  await page.getByRole('dialog').getByRole('button', { name: 'Accept match' }).click()
  // Scoped to the conversation: while a route streams, React briefly keeps a hidden copy of the page.
  await expect(page.getByRole('log').getByText(/Match made on/)).toBeVisible()
  await shot(page, ti, 'candidate', '08-candidate-accepted')
  const after = (await (await sneha.get(`/api/matches/${m2}`)).json()).data
  expect(after.candidate.displayName).toBe('Ananya Rao')
  expect(after.candidate.contact.email).toBe('ananya.rao@mail.example')
  await sneha.dispose()
  void browser
})

test('a decline records the reason and keeps the unlock spent', async ({ page }) => {
  const { role, cand } = await ids()
  const kavya = await asUser('rec-kavya')
  const res = await kavya.post('/api/matches', {
    data: { roleId: await role('MG-0103'), candidateId: await cand('Rohan') },
  })
  expect(res.status()).toBe(201)
  const id = (await res.json()).data.matchId as string
  await loginAs(page, 'cand-rohan')
  await page.goto(`/c/matches/${id}`)
  await page.getByRole('button', { name: 'Decline' }).click()
  await page.getByRole('dialog').getByLabel('Reason (optional)').selectOption('Not the right role')
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith(`/api/candidate/matches/${id}/respond`)),
    page.getByRole('dialog').getByRole('button', { name: 'Decline' }).click(),
  ])
  const m = await db.match.findUniqueOrThrow({ where: { id } })
  expect(m.status).toBe('DECLINED')
  expect(m.declineReason).toBe('Not the right role')
  expect(await db.unlockLedger.count({ where: { matchId: id, reason: 'REFUND' } })).toBe(0)
  await kavya.dispose()
})

test('48 hours later a pending request expires with a refund and M3 expires for no reply', async ({
  request,
}) => {
  const { role, cand, match } = await ids()
  const kavya = await asUser('rec-kavya')
  const res = await kavya.post('/api/matches', {
    data: { roleId: await role('MG-0103'), candidateId: await cand('Vikram') },
  })
  const id = (await res.json()).data.matchId as string
  const m3 = await match('MG-0104', 'Karthik')
  await advanceClock(request, 49)
  await kavya.get('/api/billing/unlocks')
  const fresh = await db.match.findUniqueOrThrow({ where: { id } })
  expect(fresh.status).toBe('EXPIRED')
  expect(fresh.expiredReason).toBe('CANDIDATE_NO_RESPONSE')
  expect(await db.unlockLedger.count({ where: { matchId: id, reason: 'REFUND' } })).toBe(1)
  const three = await db.match.findUniqueOrThrow({ where: { id: m3 } })
  expect(three.status).toBe('EXPIRED')
  expect(three.expiredReason).toBe('COMPANY_NO_REPLY')
  await request.post('/api/dev/clock', { data: { reset: true } })
  await kavya.dispose()
})

test('Roles for you: verified companies only, swipe to empty', async ({ page }, ti) => {
  await loginAs(page, 'cand-vikram')
  const deck = (await (await page.request.get('/api/candidate/role-deck')).json()).data as {
    company: { name: string }
  }[]
  expect(deck.some((r) => r.company.name.startsWith('Halvorsen'))).toBe(false)
  await page.goto('/c/roles')
  await shot(page, ti, 'candidate', '09-roles-for-you')
  let n = 0
  while ((await page.getByTestId('role-card').count()) && n < 20) {
    await page.getByRole('button', { name: n % 2 ? 'Not for me' : 'Interested', exact: true }).click()
    n++
    await page.waitForTimeout(250)
  }
  await expect(
    page.getByText(
      'No new roles fit your profile today. Adding a verified skill or opening up to more cities widens this.',
    ),
  ).toBeVisible()
  expect(await db.swipe.count({ where: { side: 'CANDIDATE', candidate: { firstName: 'Vikram' } } })).toBe(n)
})

test('a role with must-haves and no responsibilities still shows them to candidates', async ({
  page,
}, ti) => {
  const omar = await asUser('rec-omar')
  const me = await db.user.findUniqueOrThrow({ where: { seedKey: 'rec-omar' } })
  const skill = await db.skill.findUniqueOrThrow({ where: { name: 'Playwright' } })
  const nice = await db.skill.findUniqueOrThrow({ where: { name: 'React' } })
  const created = await omar.post('/api/roles', {
    data: {
      title: 'Must-have Only Tester',
      roleFamily: 'QA',
      seniority: 'SENIOR',
      employmentType: 'FULL_TIME',
      openings: 1,
      hiringManagerId: me.id,
      requiredSkills: [{ skillId: skill.id, minLevel: 3 }],
      niceSkills: [nice.id],
      payCurrency: 'AED',
      payPeriod: 'MONTH',
      payMin: 12000,
      payMax: 18000,
      city: 'Dubai',
      country: 'AE',
      workMode: 'REMOTE',
      noticeMaxDays: 60,
      summary: 'Own test automation for a warehouse app.',
      responsibilities: [],
      mustHaves: [
        'Hands-on Playwright in production',
        'Second must-have',
        'Third must-have',
        'Fourth must-have',
      ],
      niceToHaves: ['Has tested barcode scanners'],
      asyncQuestions: [],
    },
  })
  expect(created.status()).toBe(201)
  expect((await omar.post(`/api/roles/${(await created.json()).data.id}/publish`)).ok()).toBe(true)
  await omar.dispose()
  await loginAs(page, 'cand-aisha')
  await page.goto('/c/roles')
  const card = page.getByTestId('role-card')
  for (let n = 0; n < 20; n++) {
    if ((await card.getAttribute('aria-label'))?.startsWith('Must-have Only Tester')) break
    const before = await card.getAttribute('aria-label')
    await page.getByRole('button', { name: 'Not for me' }).click()
    await expect(card).not.toHaveAttribute('aria-label', before!)
  }
  await expect(card).toHaveAttribute('aria-label', /^Must-have Only Tester/)
  await expect(page.getByText('Fourth must-have')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Must-haves' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nice-to-haves' })).toBeVisible()
  await expect(page.getByText('Has tested barcode scanners')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What the job involves' })).toHaveCount(0)
  await shot(page, ti, 'candidate', '10-role-must-haves')
})

test('before a pitch is published, roles are a read-only preview', async ({ page }, ti) => {
  const swipes = () => db.swipe.count({ where: { side: 'CANDIDATE', candidate: { firstName: 'Neha' } } })
  const before = await swipes()
  let calls = 0
  page.on('request', (r) => {
    if (r.url().includes('/role-deck/swipe')) calls++
  })
  await loginAs(page, 'cand-neha')
  expect((await (await page.request.get('/api/candidate/role-deck')).json()).data).toEqual([])
  await page.goto('/c/roles')
  await page.waitForLoadState('networkidle')
  await expect(page.getByText("This is a preview. Companies can't see you yet.")).toBeVisible()
  await expect(
    page.getByText(/You can mark roles Interested once it is approved and you publish it/),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Check my pitch status' })).toHaveAttribute('href', '/c/home')
  await expect(page.getByRole('button', { name: 'Interested' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Not for me' })).toHaveCount(0)
  const card = page.getByTestId('role-card')
  const first = (await card.getAttribute('aria-label'))!
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(card).not.toHaveAttribute('aria-label', first)
  await page.getByRole('button', { name: 'Previous' }).click()
  await expect(card).toHaveAttribute('aria-label', first)
  await page.keyboard.press('ArrowRight')
  await expect(card).not.toHaveAttribute('aria-label', first)
  await shot(page, ti, 'candidate', '11-roles-preview')
  await db.candidateProfile.updateMany({ where: { firstName: 'Neha' }, data: { visibility: 'PAUSED' } })
  await page.goto('/c/roles')
  await expect(page.getByText('Your profile is paused, so you are not in company decks.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Go to my profile' })).toHaveAttribute('href', '/c/profile')
  await expect(page.getByRole('button', { name: 'Interested' })).toHaveCount(0)
  await db.candidateProfile.updateMany({ where: { firstName: 'Neha' }, data: { visibility: 'IN_REVIEW' } })
  expect(calls).toBe(0)
  expect(await swipes()).toBe(before)
})

test('an unverified company previews its draft deck without requests', async ({ page }) => {
  await loginAs(page, 'rec-fatima')
  await page.request.post('/api/onboarding/company', {
    data: {
      displayName: 'Dunecrest Technologies',
      legalName: 'Dunecrest Technologies FZ-LLC',
      country: 'AE',
      entityType: 'UAE_FREE_ZONE',
      city: 'Ras Al Khaimah',
      website: '',
      sizeBand: '11-50',
      title: 'Founder',
      then: 'later',
    },
  })
  const me = await db.user.findUniqueOrThrow({ where: { seedKey: 'rec-fatima' } })
  const skill = await db.skill.findUniqueOrThrow({ where: { name: 'Kubernetes' } })
  const r = await page.request.post('/api/roles', {
    data: {
      title: 'Platform Engineer',
      roleFamily: 'DEVOPS',
      seniority: 'SENIOR',
      employmentType: 'FULL_TIME',
      openings: 1,
      hiringManagerId: me.id,
      requiredSkills: [{ skillId: skill.id, minLevel: 3 }],
      niceSkills: [],
      payCurrency: 'AED',
      payPeriod: 'MONTH',
      payMin: 18000,
      payMax: 26000,
      city: 'Dubai',
      country: 'AE',
      workMode: 'HYBRID',
      noticeMaxDays: 60,
      summary: 'Run our clusters.',
      responsibilities: [],
      mustHaves: [],
      niceToHaves: [],
      asyncQuestions: [],
    },
  })
  expect(r.status()).toBe(201)
  await page.goto(`/r/deck/${(await r.json()).data.id}`)
  await expect(
    page.getByText('Preview: publish this role and verify your company to request matches.').first(),
  ).toBeVisible()
  if (await page.getByTestId('swipe-card').count())
    await expect(page.getByRole('button', { name: /Request introduction/ })).toBeDisabled()
})

test('end of deck explains what to change', async ({ page }, ti) => {
  const { role } = await ids()
  await loginAs(page, 'rec-kavya')
  await page.goto(`/r/deck/${await role('MG-0102')}`)
  await page.waitForLoadState('networkidle')
  let n = 0
  while ((await page.getByTestId('swipe-card').count()) && n < 25) {
    await page.getByRole('button', { name: 'Pass', exact: true }).click()
    n++
    await page.waitForTimeout(150)
  }
  await expect(
    page.getByText(
      "You've seen every published candidate who fits Cloud Architect. Widen the pay band or add a city to see more.",
    ),
  ).toBeVisible()
  await shot(page, ti, 'recruiter', '06-end-of-deck')
})
