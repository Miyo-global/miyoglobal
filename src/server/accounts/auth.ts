import { createHash, randomUUID } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api'
import { emailOTP, twoFactor } from 'better-auth/plugins'
import { verifyGoogleIdToken } from 'better-auth/social-providers'
import { rawDb } from '../db'
import { SHARED_DB } from '../runtime'
import { accountsEnabled, providerReady } from './config'
import { sendAccountMail } from './mail'
import { hashPassword, verifyPassword } from './password'

export const ACCOUNT_AUTH_PATH = '/api/account/auth'
export const CODE_MINUTES = 10
const RECENT_MS = 10 * 60_000

/** Per-address limit, on top of the per-source limit better-auth applies. Both live in the shared database. */
const ACCOUNT_LIMITS: Record<string, { max: number; minutes: number }> = {
  '/sign-in/email': { max: 8, minutes: 15 },
  '/sign-up/email': { max: 5, minutes: 60 },
  '/email-otp/send-verification-otp': { max: 5, minutes: 60 },
  '/email-otp/request-password-reset': { max: 5, minutes: 60 },
  '/email-otp/verify-email': { max: 10, minutes: 15 },
  '/email-otp/reset-password': { max: 10, minutes: 15 },
  '/email-otp/request-email-change': { max: 5, minutes: 60 },
  '/email-otp/change-email': { max: 10, minutes: 15 },
}

const SECOND_FACTOR_PATHS = ['/two-factor/verify-totp', '/two-factor/verify-backup-code']

/** Changing how someone signs in, or which mailbox can reset them, needs a sign-in from the last ten minutes. */
const RECENT_ONLY = ['/link-social', '/email-otp/request-email-change', '/email-otp/change-email']

async function limitAccount(path: string, email: unknown) {
  const rule = ACCOUNT_LIMITS[path]
  if (!rule || typeof email !== 'string') return
  const who = createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 32)
  const window = Math.floor(Date.now() / (rule.minutes * 60_000))
  const key = `acct:${path}:${who}:${window}`
  const row = await rawDb.authRateLimit.upsert({
    where: { key },
    create: { id: key, key, count: 1, lastRequest: BigInt(Date.now()) },
    update: { count: { increment: 1 }, lastRequest: BigInt(Date.now()) },
  })
  if (row.count > rule.max)
    throw new APIError('TOO_MANY_REQUESTS', {
      code: 'TOO_MANY_ATTEMPTS',
      message: `Too many tries for this address. Wait ${rule.minutes} minutes and try again.`,
    })
}

const SUBJECT: Record<string, string> = {
  'email-verification': 'Your MIYO code to confirm this address',
  'forget-password': 'Your MIYO code to set a new password',
  'change-email': 'Your MIYO code to confirm this address',
}

const note = (userId: string, action: string, detail = '') =>
  rawDb.authAudit.create({ data: { userId, action, detail } }).then(() => undefined)

function build() {
  return betterAuth({
    appName: 'MIYO Global',
    baseURL: process.env.ACCOUNT_BASE_URL,
    basePath: ACCOUNT_AUTH_PATH,
    secret: process.env.ACCOUNT_AUTH_SECRET,
    trustedOrigins: [process.env.ACCOUNT_BASE_URL!],
    telemetry: { enabled: false },
    logger: { level: 'error' },
    database: prismaAdapter(rawDb, { provider: SHARED_DB ? 'postgresql' : 'sqlite', transaction: true }),
    user: {
      modelName: 'authUser',
      // Set once through /api/account/intent, never by the sign-up payload.
      additionalFields: { intent: { type: 'string', required: false, input: false } },
    },
    session: {
      modelName: 'authSession',
      expiresIn: 7 * 86_400,
      updateAge: 86_400,
      // Linking, unlinking and changing the address need a sign-in from the last ten minutes.
      freshAge: RECENT_MS / 1000,
      cookieCache: { enabled: false },
    },
    account: {
      modelName: 'authIdentity',
      accountLinking: {
        enabled: true,
        // An address match never joins two accounts. Linking only starts from a signed-in Connections page.
        disableImplicitLinking: true,
        trustedProviders: ['google', 'twitter'],
        allowDifferentEmails: true,
        allowUnlinkingAll: false,
      },
    },
    verification: { modelName: 'authVerification', storeIdentifier: 'hashed' },
    rateLimit: {
      enabled: true,
      storage: 'database',
      modelName: 'authRateLimit',
      window: 60,
      max: 60,
      customRules: {
        '/sign-in/email': { window: 60, max: 10 },
        '/sign-up/email': { window: 60, max: 5 },
        '/get-session': false,
      },
    },
    // Ids are made here. The library's 'uuid' mode leaves them to Postgres, which has no default for these tables.
    advanced: { cookiePrefix: 'miyo_account', database: { generateId: () => randomUUID() } },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      password: { hash: hashPassword, verify: verifyPassword },
      onPasswordReset: async ({ user }) => {
        await rawDb.authSession.deleteMany({ where: { userId: user.id } })
        await note(user.id, 'password_reset')
      },
    },
    socialProviders: {
      ...(providerReady('google')
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID!,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
              prompt: 'select_account' as const,
              includeGrantedScopes: false,
              // The default callback only decodes the ID token. Check signature, issuer, audience and age too.
              getUserInfo: async (token: { idToken?: string }) => {
                const c =
                  token.idToken &&
                  (await verifyGoogleIdToken({
                    token: token.idToken,
                    audience: process.env.GOOGLE_CLIENT_ID!,
                  }))
                if (!c || !c.sub) return null
                return {
                  user: {
                    name: String(c.name ?? ''),
                    email: c.email ? String(c.email) : `${c.sub}@google.placeholder.invalid`,
                    emailVerified: !!c.email && c.email_verified === true,
                  },
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- provider profile shape
                  data: c as any,
                }
              },
            },
          }
        : {}),
      ...(providerReady('twitter')
        ? {
            twitter: {
              clientId: process.env.X_CLIENT_ID!,
              clientSecret: process.env.X_CLIENT_SECRET!,
              disableDefaultScope: true,
              scope: ['users.read', 'tweet.read', 'users.email'],
            },
          }
        : {}),
    },
    onAPIError: { errorURL: '/login' },
    disabledPaths: [
      '/sign-in/email-otp',
      '/email-otp/check-verification-otp',
      '/forget-password/email-otp',
      '/request-password-reset',
      '/reset-password',
      '/send-verification-email',
      '/verify-email',
      '/change-email',
      '/update-user',
      '/delete-user',
      '/get-access-token',
      '/refresh-token',
      '/account-info',
    ],
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        // Desk access needs a session that a second factor created. Record which sessions did.
        if (!SECOND_FACTOR_PATHS.includes(ctx.path)) return
        const s = ctx.context.newSession
        if (s) await note(s.user.id, 'second_factor', s.session.id)
      }),
      before: createAuthMiddleware(async (ctx) => {
        const b = ctx.body as
          { email?: string; newEmail?: string; password?: string; trustDevice?: boolean } | undefined
        // A remembered device would skip the second factor next time, and desk access would then be refused.
        if (b?.trustDevice)
          throw new APIError('BAD_REQUEST', { message: 'This beta does not remember devices.' })
        await limitAccount(ctx.path, b?.email ?? b?.newEmail)
        if (ctx.path === '/email-otp/verify-email') {
          // Whoever confirms the mailbox must also know the password on file. Otherwise someone could sign up
          // with another person's address and keep their own password on it once the owner confirms.
          const cred = await rawDb.authIdentity.findFirst({
            where: { providerId: 'credential', user: { email: String(b?.email).trim().toLowerCase() } },
          })
          const known =
            cred?.password && b?.password
              ? await verifyPassword({ hash: cred.password, password: b.password })
              : false
          if (!known)
            throw new APIError('BAD_REQUEST', {
              code: 'PASSWORD_NEEDED',
              message: 'Set a new password to continue.',
            })
        }
        if (RECENT_ONLY.includes(ctx.path)) {
          const s = await getSessionFromCtx(ctx)
          if (!s) throw new APIError('UNAUTHORIZED', { message: 'Sign in to continue.' })
          if (ctx.path === '/link-social' && !s.user.emailVerified)
            throw new APIError('FORBIDDEN', { message: 'Confirm your email address first.' })
          if (Date.now() - new Date(s.session.createdAt).getTime() > RECENT_MS)
            throw new APIError('FORBIDDEN', {
              code: 'SESSION_NOT_FRESH',
              message: 'Sign in again to change how you sign in.',
            })
        }
      }),
    },
    databaseHooks: {
      user: { create: { before: async (u) => ({ data: { ...u, image: null } }) } },
      account: {
        create: {
          // Sign-in needs the provider's stable id only, so its tokens and picture are never stored.
          before: async (a) => ({
            data: { ...a, accessToken: null, refreshToken: null, idToken: null },
          }),
          after: async (a) => note(a.userId, 'identity_linked', a.providerId),
        },
        update: {
          before: async (a) => ({
            data: { ...a, accessToken: null, refreshToken: null, idToken: null },
          }),
        },
        delete: { after: async (a) => note(a.userId, 'identity_unlinked', a.providerId) },
      },
    },
    plugins: [
      twoFactor({ issuer: 'MIYO Global', twoFactorTable: 'authTwoFactor' }),
      emailOTP({
        otpLength: 8,
        expiresIn: CODE_MINUTES * 60,
        allowedAttempts: 5,
        storeOTP: 'hashed',
        disableSignUp: true,
        sendVerificationOnSignUp: true,
        overrideDefaultEmailVerification: true,
        changeEmail: { enabled: true },
        rateLimit: { window: 60, max: 5 },
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (email.endsWith('.placeholder.invalid')) return
          await sendAccountMail({
            to: email,
            subject: SUBJECT[type] ?? 'Your MIYO code',
            text: `Your code is ${otp}\n\nIt works once and stops working after ${CODE_MINUTES} minutes. If you did not ask for it, ignore this message. MIYO will never ask you for this code.`,
          })
        },
      }),
    ],
  })
}

type Auth = ReturnType<typeof build>
let instance: Auth | null = null

/** null while verified accounts are closed on this build. */
export function accountAuth(): Auth | null {
  if (!accountsEnabled()) return null
  return (instance ??= build())
}

/** Tests change the environment between cases. */
export const resetAccountAuth = () => void (instance = null)

export async function accountSession(headers: Headers) {
  return (await accountAuth()?.api.getSession({ headers })) ?? null
}

export const isPlaceholderEmail = (email: string) => email.endsWith('.placeholder.invalid')

/** Candidate or company, chosen once. A work address suggests a company; it never grants membership. */
export async function chooseIntent(userId: string, intent: 'CANDIDATE' | 'COMPANY') {
  const n = await rawDb.authUser.updateMany({
    where: { id: userId, intent: null, emailVerified: true },
    data: { intent },
  })
  if (n.count) await note(userId, 'intent_chosen', intent)
  return n.count === 1
}
