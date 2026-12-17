import { liveDb, rawDb } from '../db'
import { inWorkspace } from '../workspace'
import { secondFactorPassed } from '../auth/session'
import { homeFor } from '../auth/token'
import { safeNext } from '../services/auth'
import { notifier } from '../adapters/notifications'

type AuthPerson = { id: string; email: string; name: string; emailVerified: boolean; intent?: string | null }

/**
 * The verified person's place in the hiring app (workspace LIVE). One verified account maps to one person:
 * - already joined: that person;
 * - the desk provisioned a staff account, or a company owner invited this exact address: that record, claimed
 *   once the address is proven (an address match alone never joins anything else, and never a sample person);
 * - otherwise a new person, once they chose "looking for a job" or "hiring".
 */
export function livePersonFor(a: AuthPerson) {
  return inWorkspace('LIVE', async () => {
    const mine = await liveDb.user.findUnique({ where: { authUserId: a.id } })
    if (mine) return mine
    if (!a.emailVerified) return null
    const email = a.email.trim().toLowerCase()
    const waiting = await liveDb.user.findFirst({ where: { email, authUserId: null } })
    if (waiting) {
      // Claimed with a conditional write, so two sign-ins at once cannot both take it.
      const n = await liveDb.user.updateMany({
        where: { id: waiting.id, authUserId: null },
        data: { authUserId: a.id },
      })
      if (!n.count) return liveDb.user.findUnique({ where: { authUserId: a.id } })
      await liveDb.companyMember.updateMany({
        where: { userId: waiting.id, status: 'INVITED' },
        data: { status: 'ACTIVE' },
      })
      await note(a.id, 'person_claimed', waiting.role)
      return liveDb.user.findUniqueOrThrow({ where: { id: waiting.id } })
    }
    if (a.intent !== 'CANDIDATE' && a.intent !== 'COMPANY') return null
    const u = await liveDb.user.create({
      data: {
        email,
        fullName: a.name.trim() || email.split('@')[0],
        role: a.intent === 'CANDIDATE' ? 'CANDIDATE' : 'RECRUITER',
        onboardingStep: 'NONE',
        authUserId: a.id,
      },
    })
    await note(a.id, 'person_created', u.role)
    await notifier.notify(u.id, 'WELCOME', {
      title: 'Welcome to MIYO',
      body:
        u.role === 'CANDIDATE'
          ? 'Your account is ready. Finish your profile and record a short pitch. Nobody sees your profile until you publish it, and no company gets your contact details without your yes.'
          : 'Your account is ready. Set up your company and send it for verification. A person at MIYO checks every company before it sees anyone’s contact details.',
      href: '/onboarding',
      dedupeKey: `welcome:${u.id}`,
    })
    return u
  })
}

const note = (userId: string, action: string, detail = '') =>
  rawDb.authAudit.create({ data: { userId, action, detail } }).then(() => undefined)

export type EnterResult =
  | { kind: 'session'; userId: string; role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN'; to: string }
  | { kind: 'redirect'; to: string }

/** Where a signed-in verified account goes next, and whether it gets an app session. */
export async function enterApp(
  a: AuthPerson & { twoFactorEnabled?: boolean | null },
  sessionId: string,
  next: unknown,
): Promise<EnterResult> {
  if (!a.emailVerified) return { kind: 'redirect', to: '/account' }
  const u = await livePersonFor(a)
  if (!u) return { kind: 'redirect', to: '/account' }
  if (u.status !== 'ACTIVE' || u.deletedAt) return { kind: 'redirect', to: '/account?error=paused' }
  const role = u.role as 'CANDIDATE' | 'RECRUITER' | 'ADMIN'
  if (role === 'ADMIN') {
    if (!u.staffRole) return { kind: 'redirect', to: '/account?error=paused' }
    if (!a.twoFactorEnabled) return { kind: 'redirect', to: '/account?setup=two-factor' }
    if (!(await secondFactorPassed(sessionId))) return { kind: 'redirect', to: '/login?error=second_factor' }
  }
  await inWorkspace('LIVE', () =>
    liveDb.user.update({ where: { id: u.id }, data: { lastLoginAt: new Date() } }),
  )
  const done = u.onboardingStep === 'DONE' || (role === 'CANDIDATE' && u.onboardingStep === 'PROFILE')
  const target = safeNext(next, role)
  const to = done
    ? (target ?? homeFor(role))
    : `/onboarding${target ? `?next=${encodeURIComponent(target)}` : ''}`
  return { kind: 'session', userId: u.id, role, to }
}
