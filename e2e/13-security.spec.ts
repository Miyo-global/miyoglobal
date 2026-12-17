import { request as pwRequest } from '@playwright/test'
import { test, expect, resetDb, db, ids, loginAs } from './fixtures'
import { asUser, assertBlindJson } from './helpers'

// Authorised security regression tests. Local environment only.
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.beforeAll(async ({ request }) => resetDb(request))

const denied = [401, 403, 404]

test('signed-out callers get 401 from private APIs', async () => {
  const anon = await pwRequest.newContext({ baseURL: 'http://localhost:3000' })
  for (const path of ['/api/matches', '/api/billing', '/api/admin/users', '/api/candidate/me', '/api/team'])
    expect((await anon.get(path)).status(), path).toBe(401)
  await anon.dispose()
})

test('a forged session cookie is rejected', async () => {
  const anon = await pwRequest.newContext({
    baseURL: 'http://localhost:3000',
    extraHTTPHeaders: {
      cookie:
        'miyo_session=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4Iiwicm9sZSI6IkFETUlOIn0.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
    },
  })
  expect((await anon.get('/api/admin/users')).status()).toBe(401)
  await anon.dispose()
})

test('roles cannot reach other roles’ APIs', async () => {
  const { role } = await ids()
  const ananya = await asUser('cand-ananya')
  const kavya = await asUser('rec-kavya')
  expect((await ananya.get('/api/admin/users')).status()).toBe(403)
  expect((await kavya.get('/api/admin/users')).status()).toBe(403)
  expect((await ananya.get(`/api/deck/${await role('MG-0101')}`)).status()).toBe(403)
  expect((await ananya.get('/api/billing')).status()).toBe(403)
  await ananya.dispose()
  await kavya.dispose()
})

test('a recruiter cannot read or change another company’s data', async () => {
  const { role, match } = await ids()
  const omar = await asUser('rec-omar')
  const kesariMatch = await match('MG-0104', 'Ananya')
  expect(denied).toContain((await omar.get(`/api/matches/${kesariMatch}`)).status())
  expect(denied).toContain((await omar.get(`/api/deck/${await role('MG-0101')}`)).status())
  expect(denied).toContain((await omar.post(`/api/roles/${await role('MG-0101')}/pause`)).status())
  expect(denied).toContain(
    (
      await omar.post(`/api/matches/${kesariMatch}/messages`, { data: { kind: 'TEXT', body: 'hello' } })
    ).status(),
  )
  const inv = await db.invoice.findFirst({ where: { payment: { company: { logoMonogram: 'NS' } } } })
  if (inv) expect(denied).toContain((await omar.get(`/api/billing/invoices/${inv.number}`)).status())
  await omar.dispose()
})

test('a candidate cannot act on someone else’s match or résumé', async () => {
  const { match, cand } = await ids()
  const rohan = await asUser('cand-rohan')
  const ananyaMatch = await match('MG-0104', 'Ananya')
  expect(denied).toContain(
    (
      await rohan.post(`/api/candidate/matches/${ananyaMatch}/respond`, {
        data: { decision: 'DECLINE', block: true },
      })
    ).status(),
  )
  expect(denied).toContain((await rohan.get(`/api/candidate/${await cand('Ananya')}/resume`)).status())
  await rohan.dispose()
})

test('a recruiter cannot download a résumé before a match is accepted', async () => {
  const { cand } = await ids()
  const kavya = await asUser('rec-kavya')
  expect((await kavya.get(`/api/candidate/${await cand('Harini')}/resume`)).status()).toBe(403)
  await kavya.dispose()
})

test('the blind profile API never carries private fields', async () => {
  const { cand } = await ids()
  const kavya = await asUser('rec-kavya')
  const res = await kavya.get(`/api/candidate/${await cand('Harini')}/blind`)
  expect(res.ok()).toBeTruthy()
  await assertBlindJson(await res.text(), 'Harini')
  await kavya.dispose()
})

test('a turned-off share link stops working and stays blind while live', async () => {
  const { role, cand } = await ids()
  const kavya = await asUser('rec-kavya')
  const anon = await pwRequest.newContext({ baseURL: 'http://localhost:3000' })
  const made = await kavya.post(`/api/roles/${await role('MG-0101')}/share-links`, {
    data: { candidateId: await cand('Harini') },
  })
  expect(made.status()).toBe(201)
  const link = (await made.json()).data as { id: string; token: string }
  const live = await anon.get(`/api/share/${link.token}`)
  expect(live.ok()).toBeTruthy()
  await assertBlindJson(await live.text(), 'Harini')
  const omar = await asUser('rec-omar')
  expect(denied).toContain((await omar.delete(`/api/share-links/${link.id}`)).status())
  expect((await kavya.delete(`/api/share-links/${link.id}`)).ok()).toBeTruthy()
  expect((await anon.get(`/api/share/${link.token}`)).status()).toBe(410)
  expect((await anon.get('/api/share/not-a-real-token')).status()).toBe(404)
  await Promise.all([kavya.dispose(), omar.dispose(), anon.dispose()])
})

test('parallel match requests never spend more unlocks than the company has', async () => {
  const { role } = await ids()
  const sneha = await asUser('rec-sneha')
  const before = (await (await sneha.get('/api/billing/unlocks')).json()).data.total as number
  const roleId = await role('MG-0104')
  const cards = (await (await sneha.get(`/api/deck/${roleId}?limit=100`)).json()).data.cards as {
    candidateId: string
  }[]
  const targets = cards.slice(0, before + 3).map((c) => c.candidateId)
  expect(targets.length).toBeGreaterThan(before)
  const results = await Promise.all(
    targets.map((candidateId) => sneha.post('/api/matches', { data: { roleId, candidateId } })),
  )
  const created = results.filter((r) => r.status() === 201).length
  expect(created).toBe(before)
  const after = (await (await sneha.get('/api/billing/unlocks')).json()).data.total as number
  expect(after).toBe(0)
  await sneha.dispose()
})

test('tampered media signatures are refused', async () => {
  const anon = await pwRequest.newContext({ baseURL: 'http://localhost:3000' })
  const res = await anon.get(`/api/media/pitches/x.mp4?exp=${Date.now() + 60_000}&pub=1&sig=bad`)
  expect(res.status()).toBe(403)
  await anon.dispose()
})

test('responses carry security headers', async () => {
  const anon = await pwRequest.newContext({ baseURL: 'http://localhost:3000' })
  const h = (await anon.get('/')).headers()
  expect(h['x-content-type-options']).toBe('nosniff')
  expect(h['x-frame-options']).toBe('DENY')
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(h['x-powered-by']).toBeUndefined()
  await anon.dispose()
})

test('an ended session and a suspended account each explain themselves at sign-in', async ({ page }) => {
  await page
    .context()
    .addCookies([{ name: 'miyo_session', value: 'expired.token.value', url: 'http://localhost:3000' }])
  await page.goto('/c/home')
  await expect(page).toHaveURL(/\/login\?.*reason=expired/)
  await expect(page.getByText('Your session ended')).toBeVisible()
  await page.context().clearCookies()
  await loginAs(page, 'cand-meera')
  await db.user.update({ where: { seedKey: 'cand-meera' }, data: { status: 'SUSPENDED' } })
  try {
    await page.goto('/c/profile')
    await expect(page).toHaveURL(/\/login\?reason=suspended/)
    await expect(page.getByText('This account is suspended')).toBeVisible()
  } finally {
    await db.user.update({ where: { seedKey: 'cand-meera' }, data: { status: 'ACTIVE' } })
  }
})

test('going offline shows a notice until the connection is back', async ({ page }) => {
  await page.goto('/pricing')
  // Let the header's link prefetches finish first. Going offline while they are queued makes WebKit log
  // "Failed to load resource" for each one, which says nothing about the offline notice under test.
  await page.waitForLoadState('networkidle')
  await page.context().setOffline(true)
  await expect(page.getByTestId('offline-banner')).toBeVisible()
  await page.context().setOffline(false)
  await expect(page.getByTestId('offline-banner')).toBeHidden()
})
