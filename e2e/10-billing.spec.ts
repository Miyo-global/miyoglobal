import type { Page } from '@playwright/test'
import { newPage, test, expect, resetDb, loginAs, shot, db, advanceClock } from './fixtures'

test.describe.configure({ timeout: 240_000 })
test.beforeAll(async ({ request }) => resetDb(request))
test.afterAll(async ({ request }) => {
  await request.post('/api/dev/clock', { data: { reset: true } })
})

async function card(page: Page, number: string) {
  await page.getByLabel('Card number').fill(number)
  await page.getByLabel('Expiry').fill('12 / 30')
  await page.getByLabel('CVC').fill('123')
}

test('Sneha: analytics locked, decline, then upgrade to Growth with an IGST invoice', async ({
  page,
}, ti) => {
  await loginAs(page, 'rec-sneha')
  await page.goto('/r/analytics')
  await expect(page.getByText('Analytics are on Growth and Team.')).toBeVisible()
  await page.goto('/r/billing')
  await shot(page, ti, 'recruiter', '01-billing-free')
  await page.getByRole('button', { name: 'Change plan' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Growth/ })
    .click()
  await expect(page.getByRole('dialog')).toContainText(
    /Growth from today: ₹[\d,.]+ \+ ₹[\d,.]+ GST = ₹[\d,.]+ for \d+–\d+ \w{3}, then ₹14,750 a month\./,
  )
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Pay ₹/ })
    .click()
  await page.waitForURL(/\/checkout\//)
  await expect(page.getByText('Test checkout. No real payment is taken.')).toBeVisible()
  await card(page, '4000 0000 0000 0002')
  await shot(page, ti, 'recruiter', '03-checkout-card')
  await page.getByRole('button', { name: /^Pay ₹/ }).click()
  await expect(
    page.getByText('The bank declined the card ending 0002. No money was taken. Try another card or UPI.'),
  ).toBeVisible()
  await shot(page, ti, 'recruiter', '05-checkout-declined')
  const kf = await db.company.findFirstOrThrow({
    where: { logoMonogram: 'KF' },
    include: { subscription: { include: { plan: true } } },
  })
  expect(kf.subscription!.plan.code).toBe('FREE')
  await card(page, '4242 4242 4242 4242')
  await page.getByRole('button', { name: /^Pay ₹/ }).click()
  await expect(
    page.getByText(
      /Paid ₹[\d,.]+ \(₹[\d,.]+ \+ ₹[\d,.]+ GST\)\. Invoice MIYO-IN-\d{4}-\d{5} is in Billing\./,
    ),
  ).toBeVisible()
  const sub = await db.subscription.findUniqueOrThrow({
    where: { companyId: kf.id },
    include: { plan: true },
  })
  expect(sub.plan.code).toBe('GROWTH')
  expect(
    await db.unlockLedger.count({ where: { companyId: kf.id, reason: 'PLAN_CHANGE_GRANT', delta: 45 } }),
  ).toBe(1)
  await page.getByRole('link', { name: 'View invoice' }).click()
  await expect(page.getByText('IGST 18%')).toBeVisible()
  await expect(page.getByText('GSTIN 29AAFCK7315M1ZQ')).toBeVisible()
  await shot(page, ti, 'recruiter', '07-invoice-inr')
  await page.goto('/r/billing')
  await expect(page.getByText('Open roles').locator('..')).toContainText('1 of 3')
  await shot(page, ti, 'recruiter', '02-billing-growth')
  await page.goto('/r/analytics')
  await expect(page.getByRole('heading', { name: 'Funnel' })).toBeVisible()
  await shot(page, ti, 'recruiter', '10-analytics')
  await page.goto('/r/team')
  await shot(page, ti, 'recruiter', '09-team')
})

test('UPI success and failure, and checkout expiry', async ({ page, request }, ti) => {
  await loginAs(page, 'rec-kavya')
  const go = async () => {
    const r = await page.request.post('/api/billing/checkout', {
      data: { purpose: 'EXTRA_UNLOCKS', quantity: 1 },
    })
    await page.goto((await r.json()).data.url)
    await page.getByRole('tab', { name: 'UPI' }).click()
  }
  await go()
  await page.getByLabel('UPI ID').fill('failure@miyo')
  await page.getByRole('button', { name: /^Pay ₹/ }).click()
  await expect(
    page.getByText('The UPI request was declined in the app. No money was taken. Try again or use a card.'),
  ).toBeVisible({ timeout: 10_000 })
  await page.getByLabel('UPI ID').fill('success@miyo')
  await page.getByRole('button', { name: /^Pay ₹/ }).click()
  await expect(page.getByText('Waiting for approval in your UPI app')).toBeVisible()
  await shot(page, ti, 'recruiter', '04-checkout-upi-wait')
  await expect(page.getByText(/Paid ₹413/)).toBeVisible({ timeout: 10_000 })
  await go()
  await advanceClock(request, 1)
  await page.getByLabel('UPI ID').fill('success@miyo')
  await page.getByRole('button', { name: /^Pay ₹/ }).click()
  await expect(page.getByText('This checkout expired. Go back to Billing to start again.')).toBeVisible({
    timeout: 10_000,
  })
  await request.post('/api/dev/clock', { data: { reset: true } })
})

test('Omar pays by bank transfer; Yusuf marks it paid', async ({ page, browser }, ti) => {
  await loginAs(page, 'rec-omar')
  const an = await db.company.findFirstOrThrow({ where: { logoMonogram: 'AN' } })
  const before = (await (await page.request.get('/api/billing/unlocks')).json()).data.purchased
  await page.goto('/r/billing')
  await page.getByRole('button', { name: 'Buy unlocks' }).click()
  await page.getByRole('dialog').getByRole('radio', { name: '5 unlocks', exact: true }).check()
  await page.getByRole('dialog').getByRole('button', { name: 'Pay AED 78.75' }).click()
  await page.waitForURL(/\/checkout\//)
  await expect(page.getByRole('tab', { name: 'UPI' })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Bank transfer' }).click()
  await shot(page, ti, 'recruiter', '06-checkout-bank')
  await page.getByRole('button', { name: 'I have sent the transfer' }).click()
  await expect(page.getByText(/Payment recorded as pending/)).toBeVisible()
  const pending = await db.payment.findFirstOrThrow({ where: { companyId: an.id, status: 'PENDING' } })
  const desk = await newPage(browser)
  await loginAs(desk, 'admin-yusuf')
  await desk.goto('/admin/payments?status=PENDING')
  await desk.getByRole('button', { name: 'Mark as paid' }).click()
  await desk.getByRole('dialog').getByRole('button', { name: 'Mark as paid' }).click()
  await expect(desk.getByText('Marked as paid. Invoice issued.')).toBeVisible()
  await desk.close()
  const paid = await db.payment.findUniqueOrThrow({ where: { id: pending.id }, include: { invoice: true } })
  expect(paid.status).toBe('SUCCEEDED')
  expect(paid.invoice!.number).toMatch(/^MIYO-AE-\d{4}-\d{5}$/)
  expect((await (await page.request.get('/api/billing/unlocks')).json()).data.purchased).toBe(before + 5)
  await page.goto(`/r/billing/invoices/${paid.invoice!.number}`)
  await expect(page.getByText('VAT 5%').first()).toBeVisible()
  await shot(page, ti, 'recruiter', '08-invoice-aed')
})

test('Kavya schedules a downgrade; a month later two newest roles are paused', async ({ page, request }) => {
  await loginAs(page, 'rec-kavya')
  await page.goto('/r/billing')
  await page.getByRole('button', { name: 'Change plan' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Free Trial/ })
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Schedule Free Trial' }).click()
  await expect(
    page.getByText(/You'll move to Free Trial on \d+ \w{3} \d{4}\. You keep Growth until then\./).first(),
  ).toBeVisible()
  await advanceClock(request, 31 * 24)
  await page.goto('/r/billing')
  const ns = await db.company.findFirstOrThrow({
    where: { logoMonogram: 'NS' },
    include: { subscription: { include: { plan: true } } },
  })
  expect(ns.subscription!.plan.code).toBe('FREE')
  const open = await db.role.findMany({ where: { companyId: ns.id, status: 'OPEN' } })
  const paused = await db.role.findMany({ where: { companyId: ns.id, status: 'PAUSED' } })
  expect(open).toHaveLength(1)
  expect(paused).toHaveLength(2)
  const kavya = await db.user.findUniqueOrThrow({ where: { seedKey: 'rec-kavya' } })
  const n = await db.notification.findFirstOrThrow({ where: { userId: kavya.id, kind: 'PLAN_CHANGED' } })
  for (const r of paused) expect(n.body).toContain(r.ref)
  await request.post('/api/dev/clock', { data: { reset: true } })
})
