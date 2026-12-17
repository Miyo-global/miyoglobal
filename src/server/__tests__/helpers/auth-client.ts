import { existsSync, readFileSync } from 'node:fs'
import { accountAuth, accountSession } from '../../accounts/auth'
import { MAIL_SINK } from '../../accounts/mail'

export const ORIGIN = 'http://localhost:3000'
export const PASSWORD = 'correct horse battery'
export const NEW_PASSWORD = 'another long password'

/** A browser in miniature: one cookie jar talking to the real route handler. */
export class Client {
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

export const mails = () =>
  existsSync(MAIL_SINK)
    ? readFileSync(MAIL_SINK, 'utf8')
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l) as { to: string; subject: string; text: string })
    : []
export const lastCode = (to: string) =>
  mails()
    .filter((m) => m.to === to)
    .at(-1)!
    .text.match(/code is (\d+)/)![1]

export const ENV = {
  ACCOUNTS_ENABLED: 'true',
  ACCOUNT_AUTH_SECRET: 'vitest-only-account-secret-0123456789abcdef',
  ACCOUNT_BASE_URL: ORIGIN,
  MAIL_TRANSPORT: 'sink',
  GOOGLE_CLIENT_ID: 'google-test-client',
  GOOGLE_CLIENT_SECRET: 'google-test-secret',
  X_CLIENT_ID: 'x-test-client',
  X_CLIENT_SECRET: 'x-test-secret',
}
