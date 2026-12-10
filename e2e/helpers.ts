import { request as pwRequest, type Page, type APIRequestContext } from '@playwright/test'
import { expect, loginApi, db } from './fixtures'

export async function recordPitch(page: Page, seconds = 6) {
  await page.getByRole('button', { name: 'Allow camera' }).click()
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await expect(page.getByText('Recording', { exact: true })).toBeVisible()
    await page.waitForTimeout(seconds * 1000)
    await page.getByRole('button', { name: 'Stop', exact: true }).click()
    await page.getByRole('button', { name: 'Use this take' }).click()
  }
  await page.waitForURL(/\/c\/pitch\/preview$/, { timeout: 60_000 })
}

export async function asUser(seedKey: string): Promise<APIRequestContext> {
  const ctx = await pwRequest.newContext({ baseURL: 'http://localhost:3000' })
  await loginApi(ctx, seedKey)
  return ctx
}

export async function onboardSameerViaApi(page: Page, skills = ['React']) {
  const ids = await db.skill.findMany({ where: { name: { in: skills } } })
  const r1 = await page.request.post('/api/onboarding/candidate/1', {
    data: {
      firstName: 'Sameer',
      lastName: 'Patel',
      currentTitle: 'Frontend Developer',
      roleFamily: 'ENGINEERING',
      yearsExperience: 3,
      city: 'Ahmedabad',
      country: 'IN',
      openTo: 'IN',
    },
  })
  expect(r1.ok()).toBeTruthy()
  const r2 = await page.request.post('/api/onboarding/candidate/2', {
    data: { skills: ids.map((s) => ({ skillId: s.id, level: 4, years: 3 })) },
  })
  expect(r2.ok()).toBeTruthy()
  const r3 = await page.request.post('/api/onboarding/candidate/3', {
    data: { payAmount: 14, payCurrency: 'INR', noticePeriodDays: 30, workModes: ['HYBRID'] },
  })
  expect(r3.ok()).toBeTruthy()
}

export function privateStrings(c: {
  lastName: string
  phone: string | null
  linkedinUrl: string | null
  resumeKey: string | null
  user: { email: string }
  experiences: { org: string }[]
}) {
  return [c.user.email, c.phone, c.linkedinUrl, c.resumeKey, ...c.experiences.map((e) => e.org)].filter(
    (x): x is string => !!x,
  )
}

export async function assertBlindJson(json: string, candidateFirst: string) {
  const c = await db.candidateProfile.findFirstOrThrow({
    where: { firstName: candidateFirst },
    include: { user: true, experiences: true },
  })
  expect(json).not.toContain('"lastName"')
  for (const s of privateStrings(c)) expect(json, `leaked ${s}`).not.toContain(s)
}
