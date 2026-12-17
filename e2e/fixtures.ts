import {
  test as base,
  expect,
  request as pwRequest,
  type APIRequestContext,
  type Browser,
  type Page,
  type TestInfo,
} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PrismaClient } from '@prisma/client'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { readFileSync } from 'node:fs'
import { SignJWT } from 'jose'

// Hosted-beta mode (BETA_DATABASE_URL) runs the suite against Postgres; otherwise the local SQLite file.
export const db = process.env.BETA_DATABASE_URL
  ? new PrismaClient()
  : new PrismaClient({ datasourceUrl: 'file:./dev.db' })

function fakeMicrophone() {
  const md = navigator.mediaDevices
  if (!md || (md as unknown as { __miyo?: boolean }).__miyo) return
  ;(md as unknown as { __miyo?: boolean }).__miyo = true
  const orig = md.getUserMedia.bind(md)
  md.getUserMedia = async (c?: MediaStreamConstraints) => {
    const base = await orig({ video: c?.video ?? false })
    if (!c?.audio) return base
    const ac = new AudioContext()
    const osc = ac.createOscillator()
    const dest = ac.createMediaStreamDestination()
    osc.connect(dest)
    osc.start()
    return new MediaStream([...base.getVideoTracks(), ...dest.stream.getAudioTracks()])
  }
}

// 4xx responses are expected in negative tests; ERR_INTERNET_DISCONNECTED only appears in the offline test.
const NETWORK_LOG =
  /Failed to load resource: (the server responded with a status of 4\d\d|net::ERR_INTERNET_DISCONNECTED)/

// WebKit reports a link prefetch that a navigation cancelled as an "access control" error. Nothing failed.
const CANCELLED_PREFETCH = /_rsc=[\w-]+ due to access control checks\.$/

export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ page }, use) => {
      await page.context().addInitScript(fakeMicrophone)
      const problems: string[] = []
      page.on('console', (m) => {
        if (m.type() === 'error' && !NETWORK_LOG.test(m.text())) problems.push(`console: ${m.text()}`)
      })
      page.on('pageerror', (e) => {
        if (!CANCELLED_PREFETCH.test(e.message)) problems.push(`pageerror: ${e.message}`)
      })
      page.on('response', (r) => {
        if (r.status() >= 500) problems.push(`5xx: ${r.status()} ${r.url()}`)
      })
      await use()
      expect(problems, problems.join('\n')).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export async function newPage(browser: Browser) {
  const ctx = await browser.newContext({ permissions: ['camera', 'microphone'] })
  await ctx.addInitScript(fakeMicrophone)
  return ctx.newPage()
}

export async function resetDb(request: APIRequestContext) {
  const r = await request.post('/api/dev/reset', { timeout: 60_000 })
  expect(r.ok()).toBeTruthy()
}

export async function advanceClock(request: APIRequestContext, hours: number) {
  const r = await request.post('/api/dev/clock', { data: { addHours: hours } })
  expect(r.ok()).toBeTruthy()
}

const PICKER = new Set(
  'cand-ananya cand-mohammed cand-priya cand-aisha cand-harini cand-neha cand-sameer rec-kavya rec-arjun rec-sneha rec-omar rec-rahul rec-fatima admin-divya admin-yusuf'.split(
    ' ',
  ),
)
const TAB: Record<string, string> = { cand: 'Candidates', rec: 'Companies', admin: 'MIYO desk' }

/** A session for a seeded person who is not in the picker. Only the test machine knows this secret. */
async function sessionCookie(u: { id: string; role: string }) {
  const secret =
    process.env.SESSION_SECRET || readFileSync('.env.local', 'utf8').match(/^SESSION_SECRET="?([^"\n]+)/m)![1]
  const value = await new SignJWT({ role: u.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(u.id)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(secret))
  return `miyo_session=${value}`
}

export async function setSession(page: Page, u: { id: string; role: string }) {
  const [name, value] = (await sessionCookie(u)).split(/=(.*)/s)
  await page.context().addCookies([{ name, value, url: 'http://localhost:3000' }])
}

export async function loginAs(page: Page, seedKey: string) {
  const u = await db.user.findUniqueOrThrow({ where: { seedKey } })
  if (!PICKER.has(seedKey)) {
    await setSession(page, u)
    await page.goto(u.role === 'CANDIDATE' ? '/c/home' : '/r/home')
    return u
  }
  await page.goto('/login')
  await page.getByRole('tab', { name: TAB[seedKey.split('-')[0]] }).click()
  await page.getByTestId(`quick-login-${seedKey}`).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 })
  return u
}

export async function asSeeded(seedKey: string): Promise<APIRequestContext> {
  const u = await db.user.findUniqueOrThrow({ where: { seedKey } })
  return pwRequest.newContext({
    baseURL: 'http://localhost:3000',
    extraHTTPHeaders: { cookie: await sessionCookie(u) },
  })
}

export async function shot(page: Page, testInfo: TestInfo, role: string, name: string) {
  const dir = path.join('qa', 'screenshots', testInfo.project.name, role)
  mkdirSync(dir, { recursive: true })
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true })
}

export async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .exclude('nextjs-portal')
    .analyze()
  const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(
    bad.map(
      (v) =>
        `${v.id}: ${v.nodes
          .map((n) => n.target.join(' '))
          .slice(0, 3)
          .join(', ')}`,
    ),
  ).toEqual([])
}

export function captureApi(page: Page, pattern: RegExp) {
  const bodies: string[] = []
  page.on('response', async (r) => {
    if (pattern.test(r.url()) && (r.headers()['content-type'] ?? '').includes('json')) {
      try {
        bodies.push(await r.text())
      } catch {}
    }
  })
  return bodies
}

export async function ids() {
  const role = async (ref: string) => (await db.role.findUniqueOrThrow({ where: { ref } })).id
  const cand = async (first: string) =>
    (await db.candidateProfile.findFirstOrThrow({ where: { firstName: first } })).id
  const match = async (ref: string, first: string) =>
    (await db.match.findFirstOrThrow({ where: { role: { ref }, candidate: { firstName: first } } })).id
  return { role, cand, match }
}

export const isMobile = (testInfo: TestInfo) => testInfo.project.name === 'mobile'
