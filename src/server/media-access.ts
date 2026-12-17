import { db } from './db'
import { now } from './clock'
import type { SessionUser } from './auth/session'
import { deskAllows } from '@/lib/desk-roles'

/** Desk area that governs each kind of file, for the staff role check. */
const DESK_AREA: Record<string, string> = {
  pitches: 'pitches',
  posters: 'pitches',
  photos: 'pitches',
  resumes: 'select',
  certificates: 'certificates',
  assessments: 'assessments',
  verification: 'verification',
  answers: 'reports',
}
/** Sample desk: any admin. Verified desk: only the staff roles that work with that kind of file. */
const deskMay = (u: SessionUser, kind: string) =>
  u.workspace !== 'LIVE' || deskAllows(u.staffRole, DESK_AREA[kind] ?? '', false)

/**
 * Who may read a stored file right now. Checked on every request, range requests included, so a withdrawn
 * permission, a hidden profile or a closed account stops access at once, whatever links were handed out.
 * Lookups go through the request's workspace fence: a file of the other workspace is never found.
 */
export async function mayRead(user: SessionUser | null, key: string, pub: boolean): Promise<boolean> {
  const [kind, owner] = key.split('/')
  // Fictional sample media (fixtures) and the public sample portraits carry no real person.
  if (kind === 'fixtures' || kind === 'samples') return true
  if (kind === 'pitches' || kind === 'posters' || kind === 'photos')
    return mayViewProfileMedia(user, owner, pub)
  if (!user) return false
  // Staff: the owner must exist in this request's workspace, and the staff role must cover the file.
  const admin = user.role === 'ADMIN'
  if (admin && !deskMay(user, kind)) return false
  const mine = <T extends object>(own: T) => (admin ? {} : own)
  if (kind === 'certificates' || kind === 'resumes')
    return !!(await db.candidateProfile.findFirst({ where: { id: owner, ...mine({ userId: user.id }) } }))
  if (kind === 'assessments')
    return !!(await db.assessment.findFirst({
      where: { id: owner, ...mine({ candidate: { userId: user.id } }) },
    }))
  const member = { members: { some: { userId: user.id, status: 'ACTIVE' } } }
  if (kind === 'verification')
    return !!(await db.verificationCase.findFirst({ where: { id: owner, ...mine({ company: member }) } }))
  if (kind === 'answers')
    return !!(await db.match.findFirst({
      where: { id: owner, ...mine({ OR: [{ candidate: { userId: user.id } }, { company: member }] }) },
    }))
  return false
}

async function mayViewProfileMedia(user: SessionUser | null, candidateId: string, pub: boolean) {
  const c = await db.candidateProfile.findUnique({ where: { id: candidateId }, include: { user: true } })
  if (!c) return false
  if (user?.id === c.userId) return true
  if (user?.role === 'ADMIN') return deskMay(user, 'pitches')
  if (c.user.deletedAt || c.user.status !== 'ACTIVE') return false
  if (c.hideMedia) return false
  // Share links and the public profile: only while the profile is published.
  if (pub || !user) return pub && c.visibility === 'PUBLISHED'
  if (user.role !== 'RECRUITER') return false
  const member = await db.companyMember.findFirst({ where: { userId: user.id, status: 'ACTIVE' } })
  if (!member) return false
  if (await db.blockedCompany.findFirst({ where: { candidateId, companyId: member.companyId } })) return false
  if (c.visibility === 'PUBLISHED') return true
  // Not published: only a company the person agreed to be shown to, while that answer stands.
  const t = await now()
  const shown = await db.selectPermission.findFirst({
    where: {
      candidateId,
      companyId: member.companyId,
      status: 'GRANTED',
      revokedAt: null,
      expiresAt: { gt: t },
    },
  })
  if (shown) return true
  return !!(await db.match.findFirst({
    where: { candidateId, companyId: member.companyId, status: { in: ['REQUESTED', 'ACTIVE', 'HIRED'] } },
  }))
}
