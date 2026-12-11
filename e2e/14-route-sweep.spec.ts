import { test, expect, resetDb, loginAs, db, ids } from './fixtures'

// Loads every page that no journey spec opens directly, as the right persona,
// and checks it renders a page heading without server errors.
test.describe.configure({ timeout: 180_000 })
test.beforeAll(async ({ request }) => resetDb(request))

async function sweep(page: import('@playwright/test').Page, paths: string[]) {
  for (const p of paths) {
    const res = await page.goto(p)
    expect(res?.status(), p).toBeLessThan(400)
    await expect(page.getByRole('heading', { level: 1 }).first(), p).toBeVisible()
  }
}

test('public and legal pages', async ({ page }) => {
  await sweep(page, ['/legal/privacy', '/legal/terms', '/legal/recruitment-notice', '/beta-access'])
})

test('candidate pages', async ({ page }) => {
  await loginAs(page, 'cand-ananya')
  const scored = await db.assessment.findFirstOrThrow({
    where: { candidate: { user: { seedKey: 'cand-ananya' } }, status: 'SCORED' },
  })
  await sweep(page, [
    '/c/pitch/preview',
    '/c/roles/interested',
    '/c/settings',
    '/c/notifications',
    `/c/assessments/${scored.id}/result`,
  ])
})

test('recruiter pages', async ({ page }) => {
  const { cand } = await ids()
  await loginAs(page, 'rec-kavya')
  await sweep(page, ['/r/shortlist', '/r/notifications', `/r/candidates/${await cand('Harini')}`])
})

test('an unknown page shows the 404 card', async ({ page }) => {
  const res = await page.goto('/no-such-page')
  expect(res?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
