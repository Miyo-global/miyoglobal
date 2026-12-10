import { db } from '../db'
import { fail } from '@/lib/errors'
import type { PlanFeatures } from '@/lib/types'
import { json } from '../db'

export async function recruiterContext(userId: string) {
  const member = await db.companyMember.findFirst({
    where: { userId, status: 'ACTIVE' },
    include: { company: { include: { subscription: { include: { plan: true } } } } },
  })
  if (!member) return null
  const plan = member.company.subscription?.plan
  return {
    member,
    company: member.company,
    plan: plan ?? null,
    features: json<PlanFeatures>(plan?.features, {}),
    canAdminBilling: member.memberRole === 'OWNER' || member.memberRole === 'ADMIN',
    hasSeat: member.hasSeat,
  }
}

export type RecruiterCtx = NonNullable<Awaited<ReturnType<typeof recruiterContext>>>

export async function requireRecruiter(userId: string): Promise<RecruiterCtx> {
  const ctx = await recruiterContext(userId)
  if (!ctx) return fail('FORBIDDEN', 'Set up your company first.')
  return ctx
}

export async function ownerOf(companyId: string) {
  return db.companyMember.findFirst({ where: { companyId, memberRole: 'OWNER' }, include: { user: true } })
}

export async function memberUserIds(companyId: string) {
  return (
    await db.companyMember.findMany({ where: { companyId, status: 'ACTIVE' }, select: { userId: true } })
  ).map((m) => m.userId)
}

export async function adminUserIds() {
  return (await db.user.findMany({ where: { role: 'ADMIN', status: 'ACTIVE' }, select: { id: true } })).map(
    (u) => u.id,
  )
}

export function tierTooltip(tier: string, checks: { kind: string; result: string; checkedAt: Date }[]) {
  const names: Record<string, string> = {
    GSTIN: 'GSTIN',
    MCA: 'MCA',
    PAN: 'PAN',
    DPIIT: 'DPIIT',
    UDYAM: 'Udyam',
    LINKEDIN: 'LinkedIn',
    TRADE_LICENCE: 'trade licence',
    DUNS: 'D-U-N-S',
    MNC_PARENT: 'parent company',
    DNS: 'domain',
  }
  const passed = checks
    .filter((c) => c.result === 'PASS' && names[c.kind] && c.kind !== 'DNS')
    .map((c) => names[c.kind])
  const label =
    tier === 'TRUSTED'
      ? 'Trusted'
      : tier === 'VERIFIED'
        ? 'Verified'
        : tier === 'BASIC'
          ? 'Basic'
          : 'Not verified'
  if (!passed.length || tier === 'NONE') return label
  const list =
    passed.length === 1 ? passed[0] : `${passed.slice(0, -1).join(', ')} and ${passed[passed.length - 1]}`
  const when = checks[0]?.checkedAt
  const d = when
    ? when.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
    : ''
  return `${label}: ${list} checked${d ? ` on ${d}` : ''}.`
}
