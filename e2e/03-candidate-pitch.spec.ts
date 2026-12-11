import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import ffmpeg from 'ffmpeg-static'
import { newPage, test, expect, resetDb, loginAs, shot, db, captureApi, ids } from './fixtures'
import { asUser, assertBlindJson, onboardSameerViaApi, recordPitch } from './helpers'

test.describe.configure({ timeout: 240_000 })
let longVideo = ''

test.beforeAll(async ({ request }) => {
  await resetDb(request)
  const dir = mkdtempSync(path.join(os.tmpdir(), 'miyo-e2e-'))
  longVideo = path.join(dir, 'long.mp4')
  execFileSync(ffmpeg as unknown as string, [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=c=0x0b192f:s=160x284:r=8:d=75',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=300',
    '-t',
    '75',
    '-c:v',
    'libx264',
    '-preset',
    'ultrafast',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    longVideo,
  ])
})

test('record, review, retake, approve, publish, pause and resume', async ({ page, browser }, ti) => {
  await loginAs(page, 'cand-sameer')
  await onboardSameerViaApi(page)
  await page.goto('/c/home')
  await expect(
    page.getByText("Companies can't see you until your pitch is published. It takes about five minutes."),
  ).toBeVisible()
  await shot(page, ti, 'candidate', '01-home-empty')
  await page.goto('/c/pitch')
  await page.getByTestId('pitch-upload-input').setInputFiles(longVideo)
  await expect(page.getByText('This video is 1:15. Pitches can be up to 60 seconds.')).toBeVisible()
  await page.getByRole('button', { name: 'Allow camera' }).click()
  await shot(page, ti, 'candidate', '02-recorder-ready')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.getByText('Recording', { exact: true })).toBeVisible()
  await shot(page, ti, 'candidate', '03-recording')
  await page.waitForTimeout(6000)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.getByRole('button', { name: 'Retake this prompt' }).click()
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.waitForTimeout(6000)
    await page.getByRole('button', { name: 'Stop', exact: true }).click()
    await page.getByRole('button', { name: 'Use this take' }).click()
  }
  await page.waitForURL(/\/c\/pitch\/preview$/, { timeout: 60_000 })
  await expect(page.getByRole('textbox', { name: 'Transcript' })).toHaveValue(/demo mode/)
  await expect(page.locator('video').first()).toBeVisible()
  await shot(page, ti, 'candidate', '04-preview')
  await page.getByRole('button', { name: 'Submit for review' }).click()
  await page.waitForURL(/\/c\/home$/)
  await expect(
    page
      .getByText('Sent to the MIYO desk. We review pitches within one working day, usually by 18:00 IST.')
      .first(),
  ).toBeVisible()
  expect((await db.candidateProfile.findFirstOrThrow({ where: { firstName: 'Sameer' } })).visibility).toBe(
    'IN_REVIEW',
  )
  await shot(page, ti, 'candidate', '05-submitted')

  const desk = await newPage(browser)
  await loginAs(desk, 'admin-divya')
  await desk.goto('/admin/pitches')
  await desk.getByRole('link', { name: /Sameer Patel/ }).click()
  const card = desk.locator('section', { hasText: 'Sameer Patel' })
  await card.getByLabel('Note to the candidate').fill('Audio drops at 0:41. Please record prompt 2 again.')
  await card.getByRole('button', { name: 'Request changes' }).click()
  await expect(desk.getByText('Sent back to the candidate.')).toBeVisible()

  await page.goto('/c/home')
  await expect(
    page.getByText(
      'Divya from the MIYO desk asked for a retake: “Audio drops at 0:41. Please record prompt 2 again.”',
    ),
  ).toBeVisible()
  await shot(page, ti, 'candidate', '06-changes-requested')
  await page.getByRole('link', { name: 'Record again' }).click()
  await recordPitch(page, 6)
  await page.getByRole('button', { name: 'Submit for review' }).click()
  await page.waitForURL(/\/c\/home$/)

  await desk.goto('/admin/pitches')
  await desk.getByRole('link', { name: /Sameer Patel/ }).click()
  await desk.locator('section', { hasText: 'Sameer Patel' }).getByRole('button', { name: 'Approve' }).click()
  await expect(desk.getByText("Sameer Patel's pitch approved.")).toBeVisible()
  await desk.close()

  await page.goto('/c/home')
  await page.getByRole('button', { name: 'Publish my pitch' }).click()
  await expect(page.getByText('Your pitch is live in company decks.')).toBeVisible()
  expect((await db.candidateProfile.findFirstOrThrow({ where: { firstName: 'Sameer' } })).visibility).toBe(
    'PUBLISHED',
  )
  await shot(page, ti, 'candidate', '07-published')

  const { role, cand } = await ids()
  const kavya = await asUser('rec-kavya')
  const sameerId = await cand('Sameer')
  const deckIds = async () =>
    (
      (await (await kavya.get(`/api/deck/${await role('MG-0101')}?limit=100`)).json()).data.cards as {
        candidateId: string
      }[]
    ).map((c) => c.candidateId)
  expect(await deckIds()).toContain(sameerId)
  await page.goto('/c/profile')
  await shot(page, ti, 'candidate', '08-profile')
  await page.getByRole('button', { name: 'Pause my profile' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Pause my profile' }).click()
  await expect(page.getByText('Profile paused.')).toBeVisible()
  expect(await deckIds()).not.toContain(sameerId)
  await page.getByRole('button', { name: 'Resume my profile' }).click()
  await expect(page.getByText('Your profile is back in company decks.')).toBeVisible()
  expect(await deckIds()).toContain(sameerId)
  await page.goto('/c/profile/preview')
  await expect(page.getByRole('heading', { name: 'Sameer P.' })).toBeVisible()
  await shot(page, ti, 'candidate', '09-preview-as-company')
  await page.getByRole('tab', { name: 'After match' }).click()
  await expect(page.getByRole('heading', { name: 'Sameer Patel' })).toBeVisible()
  await kavya.dispose()
})

test('company-facing JSON never carries private fields before a match', async ({ page }) => {
  const { role, cand } = await ids()
  await loginAs(page, 'rec-kavya')
  const bodies = captureApi(page, /\/api\/(deck|candidate)\//)
  await page.request
    .get(`/api/deck/${await role('MG-0101')}?limit=100`)
    .then(async (r) => bodies.push(await r.text()))
  for (const first of ['Zoya', 'Harini', 'Arnav']) {
    const r = await page.request.get(`/api/candidate/${await cand(first)}/blind`)
    expect(r.ok()).toBeTruthy()
    const text = await r.text()
    await assertBlindJson(text, first)
  }
  const deck = bodies.join('\n')
  for (const first of ['Zoya', 'Harini', 'Arnav', 'Rohan']) await assertBlindJson(deck, first)
})
