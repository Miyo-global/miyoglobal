import type { Page } from '@playwright/test'
import { newPage, test, expect, resetDb, loginAs, shot, db, ids } from './fixtures'
import { onboardSameerViaApi } from './helpers'

test.describe.configure({ timeout: 300_000 })
test.beforeAll(async ({ request }) => resetDb(request))

function watchCorrectIndex(page: Page) {
  const leaks: string[] = []
  page.on('response', async (r) => {
    try {
      const t = await r.text()
      if (t.includes('correctIndex')) leaks.push(r.url())
    } catch {}
  })
  return leaks
}

async function startExam(page: Page, skill: string, query = '') {
  const s = await db.skill.findUniqueOrThrow({ where: { name: skill } })
  await page.goto(`/c/assessments/${s.id}/start${query}`)
  await page.getByLabel('I understand AI will score this and I can ask for a human review.').check()
  await page.getByRole('button', { name: 'Start now' }).click()
  await page.waitForURL(/\/exam$/)
  await page.waitForLoadState('networkidle')
}

test('Karthik sees the Node.js retake lock', async ({ page }, ti) => {
  await loginAs(page, 'cand-karthik')
  await page.goto('/c/assessments')
  const a = await db.assessment.findFirstOrThrow({
    where: { candidate: { firstName: 'Karthik' }, skill: { name: 'Node.js' } },
  })
  const date = a.retakeAvailableAt!.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
  await expect(page.getByRole('button', { name: `Retake from ${date}` })).toBeDisabled()
  await shot(page, ti, 'candidate', '01-list')
})

test('exam end to end, auto-submit, integrity flag, interview and human review', async ({
  page,
  browser,
}, ti) => {
  const leaks = watchCorrectIndex(page)
  await loginAs(page, 'cand-sameer')
  await onboardSameerViaApi(page, ['React', 'TypeScript', 'Node.js'])
  const me = await db.candidateProfile.findFirstOrThrow({ where: { firstName: 'Sameer' } })

  const react = await db.skill.findUniqueOrThrow({ where: { name: 'React' } })
  await page.goto(`/c/assessments/${react.id}/start`)
  await expect(page.getByRole('button', { name: 'Start now' })).toBeDisabled()
  await shot(page, ti, 'candidate', '02-consent')
  await page.getByLabel('I understand AI will score this and I can ask for a human review.').check()
  await page.getByRole('button', { name: 'Start now' }).click()
  await page.waitForURL(/\/exam$/)
  const a = await db.assessment.findFirstOrThrow({
    where: { candidateId: me.id, status: 'IN_PROGRESS' },
    include: { items: { orderBy: { order: 'asc' } } },
  })
  expect(a.items).toHaveLength(11)
  await expect(page.getByText('question 1 of 11')).toBeVisible()
  await shot(page, ti, 'candidate', '03-exam-question')
  for (const item of a.items) {
    if (item.kind === 'MCQ') {
      const opts = item.options as string[]
      await page.waitForTimeout(3200)
      await page.getByRole('radio', { name: opts[item.correctIndex!], exact: true }).check()
      await page.getByRole('button', { name: 'Next', exact: true }).click()
    } else {
      await page
        .getByLabel('Your answer')
        .fill(
          'I would open the React profiler first and measure which rows re-render. Then I would memo the row component, use useMemo for the filtered list, virtualise the table and debounce the filter input. I would keep stable keys so React can reuse rows, and measure again after each change to confirm the gain on a mid-range phone.',
        )
      await shot(page, ti, 'candidate', '04-short-task')
    }
  }
  await page.getByRole('button', { name: 'Submit exam' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Submit exam' }).click()
  await page.waitForURL(/\/result$/)
  await expect(page.getByTestId('score-card')).toBeVisible()
  const scored = await db.assessment.findUniqueOrThrow({ where: { id: a.id } })
  expect(scored.status).toBe('SCORED')
  expect(scored.score!).toBeGreaterThanOrEqual(70)
  await expect(page.getByText('A verified React badge is on your profile.')).toBeVisible()
  await shot(page, ti, 'candidate', '05-exam-result')
  await page.getByLabel('Show on my profile').check()
  await expect(page.getByText('Companies can now see this score.')).toBeVisible()
  await page.goto('/c/profile')
  await expect(page.getByLabel(/React verified/).first()).toBeVisible()

  await startExam(page, 'TypeScript', '?testLimitSec=12')
  await expect(page.getByText("Time's up. We submitted your answers.")).toBeVisible({ timeout: 40_000 })
  await expect(page).toHaveURL(/\/result$/)

  await startExam(page, 'Node.js')
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    })
  }
  await page.getByRole('button', { name: 'Submit exam' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Submit exam' }).click()
  await page.waitForURL(/\/result$/)
  await expect(page.getByText('Pending review by the MIYO desk.').first()).toBeVisible()
  await expect(page.getByLabel('Show on my profile')).toBeDisabled()
  expect(
    (await db.assessment.findFirstOrThrow({ where: { candidateId: me.id, skill: { name: 'Node.js' } } }))
      .status,
  ).toBe('FLAGGED')
  await shot(page, ti, 'candidate', '08-pending-review')

  await page.goto('/c/assessments/interview/start')
  await expect(page.getByText('Camera and microphone working')).toBeVisible({ timeout: 20_000 })
  await page.getByLabel('I understand AI will score this and I can ask for a human review.').check()
  await page.getByRole('button', { name: 'Start now' }).click()
  await page.waitForURL(/\/interview$/)
  const prompts: string[] = []
  for (let q = 0; q < 5; q++) {
    const card = page.getByTestId('interview-question')
    await expect(card).toBeVisible()
    prompts.push((await card.innerText()).trim())
    if (q === 0) await shot(page, ti, 'candidate', '06-interview-question')
    await page.getByRole('button', { name: "I'm ready" }).click()
    await page.getByRole('button', { name: 'Allow camera' }).click()
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.waitForTimeout(2500)
    await page.getByRole('button', { name: 'Stop', exact: true }).click()
    await page.getByRole('button', { name: 'Use this take' }).click()
    if (q < 4) await expect(page.getByText(`question ${q + 2} of 5`)).toBeVisible({ timeout: 40_000 })
  }
  await page.waitForURL(/\/result$/, { timeout: 60_000 })
  expect(prompts[2]).toMatch(/^follow-up\s+You mentioned (\S+)\. What would you do differently/i)
  const term = prompts[2].match(/You mentioned (\S+)\./)![1]
  expect(
    'Transcript generated in demo mode. Real transcription runs when an AI provider is configured.',
  ).toContain(term)
  const card = page.getByTestId('score-card')
  await expect(card.locator('dt')).toHaveCount(4)
  await shot(page, ti, 'candidate', '07-interview-scorecard')
  const interview = await db.assessment.findFirstOrThrow({ where: { candidateId: me.id, type: 'INTERVIEW' } })
  const before = interview.score!
  await page.getByRole('button', { name: 'Request a human review' }).click()
  await page.getByRole('dialog').getByLabel('Note (optional)').fill('Question 3 was cut off.')
  await page.getByRole('dialog').getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByText('You asked for a human review.')).toBeVisible()

  const desk = await newPage(browser)
  await loginAs(desk, 'admin-divya')
  await desk.goto('/admin/assessments')
  await desk.getByRole('link', { name: /Sameer Patel.*AI interview/ }).click()
  const row = desk.locator('section', { hasText: 'Sameer Patel · AI interview' })
  await row
    .getByLabel('Note to the candidate')
    .fill('Answer 3 was cut off by the recording; scored from the transcript.')
  await row.getByLabel('New score').fill('66')
  await row.getByRole('button', { name: 'Adjust score' }).click()
  await expect(desk.getByText('Review saved. The candidate is notified.')).toBeVisible()
  await desk.close()
  await page.goto('/c/notifications')
  await expect(page.getByText(`Score changed from ${before} to 66.`, { exact: false })).toBeVisible()
  expect(leaks).toEqual([])
})

test('unpublished scores never reach companies', async ({ page }) => {
  const { cand } = await ids()
  await loginAs(page, 'rec-kavya')
  const r = await page.request.get(`/api/candidate/${await cand('Zoya')}/blind`)
  const text = await r.text()
  expect(text).not.toContain('"score":64')
  expect(text).not.toContain('correctIndex')
})
