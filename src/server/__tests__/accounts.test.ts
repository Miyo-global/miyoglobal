import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { SignJWT, exportJWK, generateKeyPair, type CryptoKey } from 'jose'
import { rawDb } from '../db'
import { accountAuth, accountSession, chooseIntent, resetAccountAuth } from '../accounts/auth'
import { accountsMissing, mailTransport } from '../accounts/config'
import { MAIL_SINK } from '../accounts/mail'

const ORIGIN = 'http://localhost:3000'
const PASSWORD = 'correct horse battery'
const NEW_PASSWORD = 'another long password'

/** A browser in miniature: one cookie jar talking to the real route handler. */
class Client {
  jar = new Map<string, string>()
  async call(path: string, body?: object, url = `${ORIGIN}/api/account/auth${path}`) {
    const res = await accountAuth()!.handler(
      new Request(url, {
        method: body ? 'POST' : 'GET',
        headers: {
          origin: ORIGIN,
          cookie: this.cookie(),
          'x-forwarded-for': `10.0.0.${Math.floor(Math.random() * 250)}`,
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        redirect: 'manual',
      }),
    )
    for (const c of res.headers.getSetCookie()) {
      const [pair, ...attrs] = c.split(';')
      const i = pair.indexOf('=')
      const gone = attrs.some((a) => /max-age=0/i.test(a))
      if (gone) this.jar.delete(pair.slice(0, i))
      else this.jar.set(pair.slice(0, i), pair.slice(i + 1))
    }
    return res
  }
  cookie() {
    return [...this.jar].map(([k, v]) => `${k}=${v}`).join('; ')
  }
  session() {
    return accountSession(new Headers({ cookie: this.cookie() }))
  }
}

const mails = () =>
  existsSync(MAIL_SINK)
    ? readFileSync(MAIL_SINK, 'utf8')
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l) as { to: string; subject: string; text: string })
    : []
const lastCode = (to: string) =>
  mails()
    .filter((m) => m.to === to)
    .at(-1)!
    .text.match(/code is (\d+)/)![1]

const ENV = {
  ACCOUNTS_ENABLED: 'true',
  ACCOUNT_AUTH_SECRET: 'vitest-only-account-secret-0123456789abcdef',
  ACCOUNT_BASE_URL: ORIGIN,
  MAIL_TRANSPORT: 'sink',
  GOOGLE_CLIENT_ID: 'google-test-client',
  GOOGLE_CLIENT_SECRET: 'google-test-secret',
  X_CLIENT_ID: 'x-test-client',
  X_CLIENT_SECRET: 'x-test-secret',
}

beforeEach(async () => {
  Object.assign(process.env, ENV)
  rmSync(MAIL_SINK, { force: true })
  await rawDb.authRateLimit.deleteMany()
  await rawDb.authUser.deleteMany()
  await rawDb.authVerification.deleteMany()
  resetAccountAuth()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function register(c: Client, email: string) {
  const res = await c.call('/sign-up/email', { email, password: PASSWORD, name: 'Test Person' })
  expect(res.status).toBe(200)
  const v = await c.call('/email-otp/verify-email', { email, otp: lastCode(email), password: PASSWORD })
  expect(v.status).toBe(200)
  const s = await c.call('/sign-in/email', { email, password: PASSWORD })
  expect(s.status).toBe(200)
}

describe('configuration', () => {
  it('closes sign-in when anything is missing, and never uses the mail sink on a host', () => {
    expect(accountsMissing(ENV, true)).toEqual([])
    expect(accountsMissing({ ...ENV, ACCOUNT_AUTH_SECRET: 'short' }, true)).toEqual(['ACCOUNT_AUTH_SECRET'])
    expect(accountsMissing({ ...ENV }, false)).toEqual(['BETA_DATABASE_URL'])
    expect(mailTransport({ ...ENV, VERCEL: '1' })).toBeNull()
    expect(mailTransport({ MAIL_TRANSPORT: 'zeptomail' })).toBeNull()
    process.env.ACCOUNTS_ENABLED = 'false'
    expect(accountAuth()).toBeNull()
  })
})

describe('email and password', () => {
  it('signs up, confirms the mailbox, signs in, resets, revokes the old session and signs out', async () => {
    process.env.DEMO_LOGIN_ENABLED = 'false' // sample accounts off: real sign-in must still work
    const a = new Client()
    const email = 'person@mailbox.example'
    expect((await a.call('/sign-up/email', { email, password: PASSWORD, name: 'P' })).status).toBe(200)
    const early = await a.call('/sign-in/email', { email, password: PASSWORD })
    expect(early.status).toBe(403)
    expect(
      (await a.call('/email-otp/verify-email', { email, otp: '00000000', password: PASSWORD })).status,
    ).toBe(400)
    const code = lastCode(email)
    expect((await a.call('/email-otp/verify-email', { email, otp: code, password: PASSWORD })).status).toBe(
      200,
    )
    expect((await a.call('/email-otp/verify-email', { email, otp: code, password: PASSWORD })).status).toBe(
      400,
    )
    expect((await a.call('/sign-in/email', { email, password: PASSWORD })).status).toBe(200)
    expect((await a.session())?.user.email).toBe(email)
    const stolen = a.cookie()

    const stored = await rawDb.authIdentity.findFirstOrThrow({ where: { providerId: 'credential' } })
    expect(stored.password).toMatch(/^scrypt\$65536\$8\$2\$/)
    expect(JSON.stringify(await rawDb.authVerification.findMany())).not.toContain(code)

    const b = new Client()
    expect((await b.call('/email-otp/request-password-reset', { email })).status).toBe(200)
    const reset = lastCode(email)
    expect(
      (await b.call('/email-otp/reset-password', { email, otp: reset, password: NEW_PASSWORD })).status,
    ).toBe(200)
    expect(await accountSession(new Headers({ cookie: stolen }))).toBeNull()
    expect((await b.call('/sign-in/email', { email, password: PASSWORD })).status).toBe(401)
    expect((await b.call('/sign-in/email', { email, password: NEW_PASSWORD })).status).toBe(200)
    const live = b.cookie()
    await b.call('/sign-out', {})
    expect(await accountSession(new Headers({ cookie: live }))).toBeNull()
  }, 30_000)

  it('answers the same for a known and an unknown address', async () => {
    const c = new Client()
    await register(c, 'known@mailbox.example')
    const x = new Client()
    const before = mails().length
    const known = await x.call('/email-otp/request-password-reset', { email: 'known@mailbox.example' })
    const unknown = await x.call('/email-otp/request-password-reset', { email: 'nobody@mailbox.example' })
    expect([known.status, await known.json()]).toEqual([unknown.status, await unknown.json()])
    expect(mails().length).toBe(before + 1)
    const again = await x.call('/sign-up/email', {
      email: 'known@mailbox.example',
      password: PASSWORD,
      name: 'Someone else',
    })
    expect(again.status).toBe(200)
    expect(await rawDb.authUser.count({ where: { email: 'known@mailbox.example' } })).toBe(1)
  }, 30_000)

  it('refuses an expired code', async () => {
    const c = new Client()
    const email = 'late@mailbox.example'
    await c.call('/sign-up/email', { email, password: PASSWORD, name: 'Late' })
    vi.useFakeTimers({ now: Date.now() + 11 * 60_000, toFake: ['Date'] })
    expect(
      (await c.call('/email-otp/verify-email', { email, otp: lastCode(email), password: PASSWORD })).status,
    ).toBe(400)
  })

  it('limits tries per address even when the source keeps changing', async () => {
    const codes: number[] = []
    for (let i = 0; i < 10; i++)
      codes.push(
        (await new Client().call('/sign-in/email', { email: 'x@mailbox.example', password: 'wrong wrong 1' }))
          .status,
      )
    expect(codes.slice(0, 8).every((s) => s === 401)).toBe(true)
    expect(codes.slice(8)).toEqual([429, 429])
  }, 30_000)

  it('lets a confirmed person choose candidate or company once, and refuses it in the sign-up body', async () => {
    const c = new Client()
    const email = 'chooser@mailbox.example'
    const sneaky = await c.call('/sign-up/email', { email, password: PASSWORD, name: 'C', intent: 'COMPANY' })
    expect(sneaky.status).toBe(400)
    await c.call('/sign-up/email', { email, password: PASSWORD, name: 'C' })
    const u = await rawDb.authUser.findUniqueOrThrow({ where: { email } })
    expect(u.intent).toBeNull()
    expect(await chooseIntent(u.id, 'CANDIDATE')).toBe(false)
    await c.call('/email-otp/verify-email', { email, otp: lastCode(email), password: PASSWORD })
    expect(await chooseIntent(u.id, 'CANDIDATE')).toBe(true)
    expect(await chooseIntent(u.id, 'COMPANY')).toBe(false)
  })

  it('someone who signs up with another person’s address cannot keep a password on it', async () => {
    const email = 'victim@mailbox.example'
    const attacker = new Client()
    await attacker.call('/sign-up/email', { email, password: 'attacker chose this', name: 'A' })
    const victim = new Client()
    await victim.call('/sign-up/email', { email, password: PASSWORD, name: 'V' })
    const r = await victim.call('/email-otp/verify-email', {
      email,
      otp: lastCode(email),
      password: PASSWORD,
    })
    expect([r.status, ((await r.json()) as { code: string }).code]).toEqual([400, 'PASSWORD_NEEDED'])
    await victim.call('/email-otp/request-password-reset', { email })
    await victim.call('/email-otp/reset-password', { email, otp: lastCode(email), password: PASSWORD })
    const bad = await attacker.call('/sign-in/email', { email, password: 'attacker chose this' })
    expect(bad.status).toBe(401)
    expect((await victim.call('/sign-in/email', { email, password: PASSWORD })).status).toBe(200)
  }, 30_000)

  it('an old session cannot move the account to another mailbox', async () => {
    const c = new Client()
    await register(c, 'steady@mailbox.example')
    await rawDb.authSession.updateMany({ data: { createdAt: new Date(Date.now() - 11 * 60_000) } })
    const r = await c.call('/email-otp/request-email-change', { newEmail: 'thief@mailbox.example' })
    expect([r.status, ((await r.json()) as { code: string }).code]).toEqual([403, 'SESSION_NOT_FRESH'])
  })

  it('creates no sample user and gives no sample session', async () => {
    const before = await rawDb.user.count()
    const c = new Client()
    await register(c, 'separate@mailbox.example')
    expect(await rawDb.user.count()).toBe(before)
    expect(c.jar.has('miyo_session')).toBe(false)
  })
})

/**
 * Google and X with the network stubbed at fetch. This proves our half of the contract (state, PKCE, token
 * checks, account rules). It does not prove that a real client registration works.
 */
describe('Google and X, provider network stubbed', () => {
  let key: CryptoKey
  let other: CryptoKey
  let jwk: object
  beforeAll(async () => {
    const pair = await generateKeyPair('RS256')
    key = pair.privateKey
    jwk = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }
    other = (await generateKeyPair('RS256')).privateKey
  })

  type G = { sub: string; email?: string; verified?: boolean; aud?: string; iss?: string; forged?: boolean }
  type X = { id: string; name: string; email?: string }
  const seen: { verifier?: string | null }[] = []

  async function stub(g: G | null, x: X | null = null) {
    const idToken =
      g &&
      (await new SignJWT({
        name: 'G Person',
        email: g.email,
        email_verified: g.verified ?? true,
        picture: 'https://pic.example/a.jpg',
      })
        .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
        .setSubject(g.sub)
        .setIssuer(g.iss ?? 'https://accounts.google.com')
        .setAudience(g.aud ?? ENV.GOOGLE_CLIENT_ID)
        .setIssuedAt()
        .setExpirationTime('1h')
        .sign(g.forged ? other : key))
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input)
      const json = (b: object, status = 200) =>
        new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } })
      if (url.includes('/token')) {
        seen.push({ verifier: new URLSearchParams(String(init?.body)).get('code_verifier') })
        return json({
          access_token: 'secret-access',
          token_type: 'bearer',
          expires_in: 3600,
          ...(idToken ? { id_token: idToken } : {}),
        })
      }
      if (url.includes('/oauth2/v3/certs')) return json({ keys: [jwk] })
      if (url.includes('api.x.com/2/users/me'))
        return url.includes('confirmed_email')
          ? json({
              data: {
                id: x!.id,
                name: x!.name,
                username: 'x',
                ...(x!.email ? { confirmed_email: x!.email } : {}),
              },
            })
          : json({
              data: {
                id: x!.id,
                name: x!.name,
                username: 'x',
                profile_image_url: 'https://pic.example/x.jpg',
              },
            })
      throw new Error(`unexpected request to ${url}`)
    })
  }

  async function go(
    c: Client,
    provider: 'google' | 'twitter',
    opts: { link?: boolean; deny?: boolean; state?: string } = {},
  ) {
    const start = await c.call(opts.link ? '/link-social' : '/sign-in/social', {
      provider,
      callbackURL: '/account',
      errorCallbackURL: opts.link ? '/account' : '/login',
    })
    if (start.status !== 200) return { status: start.status, body: await start.json(), to: '' }
    const auth = new URL(((await start.json()) as { url: string }).url)
    expect(auth.searchParams.get('code_challenge_method')).toBe('S256')
    const q = new URLSearchParams({ state: opts.state ?? auth.searchParams.get('state')! })
    if (opts.deny) q.set('error', 'access_denied')
    else q.set('code', 'auth-code')
    const back = await c.call('', undefined, `${ORIGIN}/api/account/auth/callback/${provider}?${q}`)
    return { status: back.status, to: back.headers.get('location') ?? '', auth }
  }

  it('signs in with each provider and keeps no token or picture', async () => {
    await stub({ sub: 'g-1', email: 'g@mailbox.example' }, { id: '990000000000000001', name: 'X Person' })
    const c = new Client()
    expect((await go(c, 'google')).to).toMatch(/\/account$/)
    expect((await c.session())?.user.emailVerified).toBe(true)
    expect(seen.at(-1)?.verifier?.length).toBeGreaterThan(40)
    const d = new Client()
    const r = await go(d, 'twitter')
    expect(r.auth!.searchParams.get('scope')).toBe('users.read tweet.read users.email')
    const s = await d.session()
    expect(s?.user.emailVerified).toBe(false)
    expect(s?.user.email).toMatch(/placeholder\.invalid$/)
    const rows = await rawDb.authIdentity.findMany()
    expect(rows.map((x) => x.accountId).sort()).toEqual(['990000000000000001', 'g-1'])
    for (const x of rows) expect([x.accessToken, x.refreshToken, x.idToken]).toEqual([null, null, null])
    for (const u of await rawDb.authUser.findMany()) expect(u.image).toBeNull()

    // Same X account again, renamed: still the same person.
    await stub(null, { id: '990000000000000001', name: 'New Name' })
    const e = new Client()
    await go(e, 'twitter')
    expect((await e.session())?.user.id).toBe(s?.user.id)

    // Adding a mailbox needs a code sent to it.
    expect((await e.call('/email-otp/request-email-change', { newEmail: 'x@mailbox.example' })).status).toBe(
      200,
    )
    expect(
      (
        await e.call('/email-otp/change-email', {
          newEmail: 'x@mailbox.example',
          otp: lastCode('x@mailbox.example'),
        })
      ).status,
    ).toBe(200)
    expect((await e.session())?.user).toMatchObject({ email: 'x@mailbox.example', emailVerified: true })
  })

  it('rejects a forged, foreign-audience or foreign-issuer Google token', async () => {
    for (const bad of [{ forged: true }, { aud: 'someone-else' }, { iss: 'https://evil.example' }]) {
      await stub({ sub: 'g-bad', email: 'bad@mailbox.example', ...bad })
      const c = new Client()
      expect((await go(c, 'google')).to).toContain('error=unable_to_get_user_info')
      expect(await c.session()).toBeNull()
    }
    expect(await rawDb.authUser.count()).toBe(0)
  })

  it('handles a declined consent screen and a wrong state without signing anyone in', async () => {
    await stub({ sub: 'g-2', email: 'g2@mailbox.example' })
    const c = new Client()
    expect((await go(c, 'google', { deny: true })).to).toContain('/login?error=access_denied')
    expect((await go(c, 'google', { state: 'made-up' })).to).toContain('error=')
    expect(await c.session()).toBeNull()
  })

  it('never joins accounts because the address matches', async () => {
    const owner = new Client()
    await register(owner, 'same@mailbox.example')
    await stub({ sub: 'g-3', email: 'same@mailbox.example' })
    const c = new Client()
    expect((await go(c, 'google')).to).toContain('error=account_not_linked')
    expect(await c.session()).toBeNull()
    expect(await rawDb.authIdentity.count({ where: { providerId: 'google' } })).toBe(0)
  })

  it('links and unlinks on request, refuses a taken identity and keeps the last way in', async () => {
    await stub({ sub: 'g-4', email: 'other@mailbox.example' })
    const a = new Client()
    await register(a, 'a@mailbox.example')
    expect((await go(a, 'google', { link: true })).to).toMatch(/\/account$/)
    const me = (await a.session())!.user.id
    const b = new Client()
    await register(b, 'b@mailbox.example')
    expect((await go(b, 'google', { link: true })).to).toContain('account_already_linked_to_different_user')
    const g = await rawDb.authIdentity.findFirstOrThrow({ where: { providerId: 'google' } })
    expect(g.userId).toBe(me)
    expect((await a.call('/unlink-account', { accountId: g.id })).status).toBe(200)
    const last = await rawDb.authIdentity.findFirstOrThrow({ where: { userId: me } })
    expect((await a.call('/unlink-account', { accountId: last.id })).status).toBe(400)
    expect(
      (await rawDb.authAudit.findMany({ where: { userId: me } })).map((x) => `${x.action}:${x.detail}`),
    ).toEqual(expect.arrayContaining(['identity_linked:google', 'identity_unlinked:google']))
  }, 30_000)

  it('asks for a recent sign-in before linking', async () => {
    await stub({ sub: 'g-5', email: 'z@mailbox.example' })
    const c = new Client()
    await register(c, 'stale@mailbox.example')
    await rawDb.authSession.updateMany({ data: { createdAt: new Date(Date.now() - 11 * 60_000) } })
    const r = await go(c, 'google', { link: true })
    expect([r.status, (r.body as { code: string }).code]).toEqual([403, 'SESSION_NOT_FRESH'])
  })

  it('offers nothing when a provider is not registered', async () => {
    delete process.env.GOOGLE_CLIENT_SECRET
    resetAccountAuth()
    const r = await go(new Client(), 'google')
    expect(r.status).toBe(404)
  })
})
