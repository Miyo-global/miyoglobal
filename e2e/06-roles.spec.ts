import type { Page } from '@playwright/test'
import { test, expect, resetDb, loginAs, shot, db, advanceClock, ids } from './fixtures'
import { asUser } from './helpers'

test.describe.configure({ timeout: 180_000 })
test.beforeAll(async ({ request }) => resetDb(request))

async function fillRole(
  page: Page,
  o: { title: string; skill: string; min: string; max: string; city: string; summary: string },
) {
  await page.getByLabel('Role title', { exact: true }).fill(o.title)
  await page.getByLabel('Add a required skill').selectOption({ label: o.skill })
  await page.getByRole('button', { name: 'Add', exact: true }).first().click()
  await page.getByLabel('Pay from').fill(o.min)
  await page.getByLabel('Pay to').fill(o.max)
  await page.getByLabel('City', { exact: true }).fill(o.city)
  await page.getByLabel('Summary', { exact: true }).fill(o.summary)
}

test('plan limits block a 4th Growth role and a 2nd Free role', async ({ page }, ti) => {
  await loginAs(page, 'rec-kavya')
  await page.goto('/r/roles')
  await expect(page.getByText('3 of 3 open roles on Growth', { exact: false })).toBeVisible()
  await shot(page, ti, 'recruiter', '01-roles-list')
  await page.goto('/r/roles/new')
  await expect(
    page
      .getByRole('tooltip')
      .filter({ hasText: 'Growth includes 3 open roles and you have 3. Close one, or move to Team for 10.' }),
  ).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Publish role' })).toBeDisabled()
  await page.context().clearCookies()
  await loginAs(page, 'rec-sneha')
  const r = await db.role.findUniqueOrThrow({ where: { ref: 'MG-0105' } })
  await page.goto(`/r/roles/${r.id}/edit`)
  await expect(
    page.getByRole('tooltip').filter({
      hasText: 'Free Trial includes 1 open role and you have 1. Close one, or move to Growth for 3.',
    }),
  ).toHaveCount(1)
  const api = await page.request.post(`/api/roles/${r.id}/publish`)
  expect(api.status()).toBe(409)
  expect((await api.json()).error.code).toBe('OPEN_ROLE_LIMIT')
})

test('Omar creates and publishes MG-0110; validation and copy warnings', async ({ page }, ti) => {
  await loginAs(page, 'rec-omar')
  await page.goto('/r/roles/new')
  await fillRole(page, {
    title: 'Rockstar QA Lead',
    skill: 'Playwright',
    min: '10000',
    max: '30000',
    city: 'Dubai',
    summary: 'Lead test automation for warehouse apps.',
  })
  await expect(
    page.getByText('"Rockstar" puts off experienced people. Describe the work instead.'),
  ).toBeVisible()
  await shot(page, ti, 'recruiter', '02-new-role-form')
  await page.getByRole('button', { name: 'Publish role' }).click()
  await expect(
    page.getByText('Keep the band tight: the maximum can be at most twice the minimum.').first(),
  ).toBeVisible()
  await page.getByLabel('Role title', { exact: true }).fill('Senior QA Engineer')
  await page.getByLabel('Pay to').fill('18000')
  if (ti.project.name === 'mobile') {
    await page.getByRole('tab', { name: 'Preview' }).click()
    await expect(page.getByTestId('role-card')).toContainText('AED 10,000–18,000 / month')
    await shot(page, ti, 'recruiter', '03-preview-panel')
    await page.getByRole('tab', { name: 'Form' }).click()
  } else {
    await expect(page.getByTestId('role-card')).toContainText('AED 10,000–18,000 / month')
    await shot(page, ti, 'recruiter', '03-preview-panel')
  }
  await page.getByRole('button', { name: 'Publish role' }).click()
  await page.waitForURL(/\/r\/roles\/(?!new)[^/]+$/)
  const role = await db.role.findFirstOrThrow({ where: { title: 'Senior QA Engineer' } })
  expect(role.ref).toBe('MG-0110')
  expect(role.status).toBe('OPEN')
  await shot(page, ti, 'recruiter', '04-role-detail')
  const aisha = await asUser('cand-aisha')
  const deck = (await (await aisha.get('/api/candidate/role-deck')).json()).data as { ref: string }[]
  expect(deck.map((r) => r.ref)).toContain('MG-0110')
  await aisha.dispose()
})

test('publishing again after a failed publish does not create a second role', async ({ page }) => {
  await loginAs(page, 'rec-omar')
  await page.goto('/r/roles/new')
  await fillRole(page, {
    title: 'Retry Publish Tester',
    skill: 'Playwright',
    min: '10000',
    max: '15000',
    city: 'Dubai',
    summary: 'Checks that one role stays one role.',
  })
  await page.route(
    '**/api/roles/*/publish',
    (r) => r.fulfill({ status: 409, json: { error: { code: 'CONFLICT', message: 'Publish failed once.' } } }),
    { times: 1 },
  )
  await page.getByRole('button', { name: 'Publish role' }).click()
  await expect(page.getByText('Publish failed once.').first()).toBeVisible()
  await page.getByRole('button', { name: 'Publish role' }).click()
  await page.waitForURL(/\/r\/roles\/(?!new)[^/]+$/)
  const made = await db.role.findMany({ where: { title: 'Retry Publish Tester' } })
  expect(made.map((r) => r.status)).toEqual(['OPEN'])
})

test('closing MG-0104 withdraws M2, refunds Kesari and tells Ananya', async ({ page }) => {
  await loginAs(page, 'rec-sneha')
  const r = await db.role.findUniqueOrThrow({ where: { ref: 'MG-0104' } })
  await page.goto(`/r/roles/${r.id}`)
  await page.getByRole('button', { name: 'Close', exact: true }).first().click()
  await page.getByRole('dialog').getByLabel('Reason').selectOption('Role cancelled')
  await page.getByRole('dialog').getByRole('button', { name: 'Close role' }).click()
  await expect(page.getByText('Full-stack Engineer (React + Go) closed.')).toBeVisible()
  const { match } = await ids()
  expect((await db.match.findUniqueOrThrow({ where: { id: await match('MG-0104', 'Ananya') } })).status).toBe(
    'CLOSED',
  )
  const bal = await (await page.request.get('/api/billing/unlocks')).json()
  expect(bal.data.total).toBe(2)
  expect(await db.unlockLedger.count({ where: { company: { logoMonogram: 'KF' }, reason: 'REFUND' } })).toBe(
    1,
  )
  const ananya = await db.user.findUniqueOrThrow({ where: { seedKey: 'cand-ananya' } })
  expect(await db.notification.count({ where: { userId: ananya.id, kind: 'MATCH_WITHDRAWN' } })).toBe(1)
})

test('share links show blind data to a logged-out viewer and expire after 7 days', async ({
  page,
  browser,
  request,
}, ti) => {
  await loginAs(page, 'rec-kavya')
  const { role, cand } = await ids()
  const res = await page.request.post(`/api/roles/${await role('MG-0101')}/share-links`, {
    data: { candidateId: await cand('Harini') },
  })
  expect(res.status()).toBe(201)
  const url = (await res.json()).data.url as string
  const path = new URL(url, 'http://localhost:3000').pathname
  const anon = await browser.newContext()
  const p = await anon.newPage()
  await p.goto(path)
  await expect(p.getByText('Shared by Kavya Reddy, Northbridge Systems')).toBeVisible()
  await expect(p.getByRole('heading', { name: 'Harini K.' })).toBeVisible()
  expect(await p.content()).not.toContain('harini.krishnan@mail.example')
  await shot(p, ti, 'public', '05-share-page')
  await advanceClock(request, 8 * 24)
  await p.goto(path)
  await expect(p.getByText(/This link expired on .* Ask Kavya Reddy for a new one\./)).toBeVisible()
  await shot(p, ti, 'public', '06-share-expired')
  await anon.close()
  await request.post('/api/dev/clock', { data: { reset: true } })
})
