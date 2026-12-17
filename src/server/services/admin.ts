import { db } from '../db'
import { now } from '../clock'
import { disposableReason } from '../disposable'
import { track } from '../events'
import { audit } from '../audit'
import { getSetting, setSetting } from '../settings'
import { notifier } from '../adapters/notifications'
import { refreshStrength } from './candidate'
import { revokeCompany } from './verification'
import { fail } from '@/lib/errors'
import { monthKey } from '@/lib/dates'

async function adminAction(
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  before?: unknown,
  after?: unknown,
) {
  await audit(adminId, action, targetType, targetId, before, after)
  await track('admin_action', { action, targetType }, { userId: adminId, role: 'ADMIN' })
}

export async function setUserStatus(
  adminId: string,
  userId: string,
  action: 'suspend' | 'reactivate',
  reason: string,
) {
  if (!reason.trim()) fail('NOTE_REQUIRED', 'Give a reason.')
  const u = await db.user.findUnique({ where: { id: userId } })
  if (!u) return fail('NOT_FOUND', 'User not found.')
  if (u.id === adminId) fail('FORBIDDEN', 'You cannot suspend your own account.')
  if (action === 'suspend' && u.role === 'RECRUITER') {
    const owned = await db.companyMember.findMany({ where: { userId, memberRole: 'OWNER' } })
    for (const m of owned) {
      const others = await db.companyMember.count({
        where: { companyId: m.companyId, memberRole: 'OWNER', userId: { not: userId } },
      })
      if (!others) fail('LAST_OWNER', 'Assign another owner first.')
    }
  }
  const status = action === 'suspend' ? 'SUSPENDED' : 'ACTIVE'
  await db.user.update({ where: { id: userId }, data: { status } })
  if (action === 'suspend' && u.role === 'CANDIDATE')
    await db.candidateProfile.updateMany({
      where: { userId, visibility: 'PUBLISHED' },
      data: { visibility: 'PAUSED' },
    })
  await adminAction(adminId, `user.${action}`, 'USER', userId, { status: u.status }, { status, reason })
  return { status }
}

export async function resetOnboarding(adminId: string, userId: string) {
  if (process.env.DEMO_TOOLS_ENABLED !== 'true')
    fail('DEMO_TOOLS_DISABLED', 'Demo tools are off on this build.')
  const u = await db.user.findUniqueOrThrow({ where: { id: userId } })
  if (u.role === 'ADMIN') fail('FORBIDDEN', 'Desk accounts have no onboarding.')
  await db.user.update({ where: { id: userId }, data: { onboardingStep: 'ROLE_SETUP' } })
  await adminAction(
    adminId,
    'user.reset_onboarding',
    'USER',
    userId,
    { onboardingStep: u.onboardingStep },
    { onboardingStep: 'ROLE_SETUP' },
  )
  return { onboardingStep: 'ROLE_SETUP' }
}

export async function compPlan(adminId: string, companyId: string, planCode: string, note: string) {
  if (!note.trim()) fail('NOTE_REQUIRED', 'Add a note for the audit log.')
  const plan = await db.plan.findUnique({ where: { code: planCode } })
  if (!plan) return fail('VALIDATION', 'Pick a plan.')
  const sub = await db.subscription.findUniqueOrThrow({ where: { companyId }, include: { plan: true } })
  await db.subscription.update({ where: { companyId }, data: { planId: plan.id, pendingPlanId: null } })
  const grant = plan.unlocksPerMonth - sub.plan.unlocksPerMonth
  if (grant > 0)
    await db.unlockLedger.create({
      data: {
        companyId,
        delta: grant,
        bucket: 'PLAN',
        reason: 'PLAN_CHANGE_GRANT',
        periodKey: monthKey(await now()),
        note,
        byUserId: adminId,
      },
    })
  await adminAction(
    adminId,
    'company.change_plan',
    'COMPANY',
    companyId,
    { plan: sub.plan.code },
    { plan: plan.code, note },
  )
  return { plan: plan.code }
}

export async function adjustLedger(
  adminId: string,
  companyId: string,
  delta: number,
  bucket: 'PLAN' | 'PURCHASED',
  note: string,
) {
  if (!note.trim()) fail('NOTE_REQUIRED', 'A note is required for every ledger adjustment.')
  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 1000)
    fail('VALIDATION', 'Enter a whole number between -1000 and 1000, not 0.')
  const row = await db.unlockLedger.create({
    data: {
      companyId,
      delta,
      bucket,
      reason: 'ADMIN_ADJUST',
      periodKey: monthKey(await now()),
      note: note.trim(),
      byUserId: adminId,
    },
  })
  await adminAction(adminId, 'ledger.adjust', 'COMPANY', companyId, undefined, { delta, bucket, note })
  return row
}

export async function reportAction(
  adminId: string,
  reportId: string,
  action: 'DISMISS' | 'HIDE_MESSAGE' | 'WARN_COMPANY' | 'SUSPEND_USER' | 'REVOKE_COMPANY',
  note: string,
) {
  const r = await db.report.findUnique({ where: { id: reportId } })
  if (!r) return fail('NOT_FOUND', 'Report not found.')
  if (!note.trim() && action !== 'DISMISS') fail('NOTE_REQUIRED', 'Add a note.')
  const t = await now()
  if (action === 'HIDE_MESSAGE') {
    if (r.targetType !== 'MESSAGE') fail('VALIDATION', 'This report is not about a message.')
    await db.message.update({ where: { id: r.targetId }, data: { hiddenAt: t } })
  }
  const companyId =
    r.targetType === 'COMPANY'
      ? r.targetId
      : r.targetType === 'MESSAGE'
        ? (await db.message.findUnique({ where: { id: r.targetId }, include: { match: true } }))?.match
            .companyId
        : null
  if (action === 'WARN_COMPANY') {
    if (!companyId) fail('VALIDATION', 'No company linked to this report.')
    const owner = await db.companyMember.findFirst({ where: { companyId: companyId!, memberRole: 'OWNER' } })
    if (owner)
      await notifier.notify(owner.userId, 'DESK_WARNING', {
        title: 'A note from the MIYO desk',
        body: note.trim(),
        href: '/r/home',
      })
  }
  if (action === 'SUSPEND_USER') {
    const uid =
      r.targetType === 'CANDIDATE'
        ? (await db.candidateProfile.findUnique({ where: { id: r.targetId } }))?.userId
        : r.targetType === 'MESSAGE'
          ? (await db.message.findUnique({ where: { id: r.targetId } }))?.senderUserId
          : (
              await db.companyMember.findFirst({
                where: { companyId: r.targetId, memberRole: { not: 'OWNER' } },
              })
            )?.userId
    if (!uid) fail('VALIDATION', 'No single user to suspend for this report. Revoke the company instead.')
    await setUserStatus(adminId, uid!, 'suspend', note)
  }
  if (action === 'REVOKE_COMPANY') {
    if (!companyId) fail('VALIDATION', 'No company linked to this report.')
    await revokeCompany(adminId, companyId!, note)
  }
  await db.report.update({
    where: { id: reportId },
    data: {
      status: action === 'DISMISS' ? 'DISMISSED' : 'ACTIONED',
      handledById: adminId,
      actionNote: note.trim() || null,
    },
  })
  await adminAction(
    adminId,
    `report.${action.toLowerCase()}`,
    'REPORT',
    reportId,
    { status: r.status },
    { action, note },
  )
  return { status: action === 'DISMISS' ? 'DISMISSED' : 'ACTIONED' }
}

export async function decideCertificate(
  adminId: string,
  id: string,
  decision: 'VERIFIED' | 'REJECTED',
  note?: string,
) {
  const c = await db.certificate.findUnique({ where: { id }, include: { candidate: true } })
  if (!c) return fail('NOT_FOUND', 'Certificate not found.')
  if (decision === 'REJECTED' && !note?.trim()) fail('NOTE_REQUIRED', 'Tell the candidate why.')
  const t = await now()
  await db.certificate.update({
    where: { id },
    data: { status: decision, reviewedById: adminId, reviewNote: note?.trim() || null },
  })
  if (decision === 'VERIFIED' && c.skillId) {
    await db.candidateSkill.updateMany({
      where: { candidateId: c.candidateId, skillId: c.skillId, verifiedBy: 'NONE' },
      data: { verifiedBy: 'CERT', verifiedAt: t },
    })
    await refreshStrength(c.candidateId)
  }
  await notifier.notify(c.candidate.userId, 'CERTIFICATE_REVIEWED', {
    title: decision === 'VERIFIED' ? 'Certificate checked' : 'Certificate not accepted',
    body:
      decision === 'VERIFIED'
        ? `${c.name} is checked by the MIYO desk.`
        : `${c.name} was not accepted: ${note}`,
    href: '/c/profile',
  })
  await adminAction(
    adminId,
    `certificate.${decision.toLowerCase()}`,
    'CERTIFICATE',
    id,
    { status: c.status },
    { status: decision, note },
  )
  return { status: decision }
}

export async function updatePlans(
  adminId: string,
  input: {
    plans: { code: string; priceAedMinor: number }[]
    extraUnlockAed: number
    extraUnlockInr?: number
  },
) {
  for (const p of input.plans) {
    if (!['GROWTH', 'TEAM'].includes(p.code)) continue
    if (!Number.isInteger(p.priceAedMinor) || p.priceAedMinor <= 0)
      fail('VALIDATION', 'Prices must be positive.')
    await db.plan.update({ where: { code: p.code }, data: { priceAedMinor: p.priceAedMinor } })
  }
  if (input.extraUnlockAed > 0) await setSetting('extra_unlock_aed', String(input.extraUnlockAed))
  await adminAction(adminId, 'plans.update', 'PLAN', 'AED', undefined, input)
  return { saved: true }
}

export const SELLER_KEYS = {
  sellerLegalName: 'seller_legal_name',
  sellerAddress: 'seller_address',
  sellerTaxId: 'seller_tax_id',
  sellerBankDetails: 'seller_bank_details',
} as const

export async function updateSettings(
  adminId: string,
  input: {
    selectFeeInr?: number
    selectFeeAed?: number
    inrPerAed?: number
    seller?: Partial<Record<keyof typeof SELLER_KEYS, string>>
    sellerApproved?: boolean
  },
) {
  for (const [k, key] of Object.entries(SELLER_KEYS))
    if (input.seller?.[k as keyof typeof SELLER_KEYS] !== undefined)
      await setSetting(key, input.seller[k as keyof typeof SELLER_KEYS]!.trim())
  if (input.sellerApproved !== undefined)
    await setSetting('seller_details_approved', String(input.sellerApproved))
  const before = {
    selectFeeInr: await getSetting('select_fee_inr'),
    selectFeeAed: await getSetting('select_fee_aed'),
    inrPerAed: await getSetting('inr_per_aed'),
  }
  if (input.selectFeeInr !== undefined)
    await setSetting('select_fee_inr', String(Math.round(input.selectFeeInr)))
  if (input.selectFeeAed !== undefined)
    await setSetting('select_fee_aed', String(Math.round(input.selectFeeAed)))
  if (input.inrPerAed !== undefined) {
    if (input.inrPerAed <= 0 || input.inrPerAed > 100) fail('VALIDATION', 'Enter a rate between 0 and 100.')
    await setSetting('inr_per_aed', String(input.inrPerAed))
  }
  await adminAction(adminId, 'settings.update', 'SETTING', 'billing', before, input)
  return { saved: true }
}

export async function moveClock(actorId: string | null, input: { addHours?: number; reset?: boolean }) {
  const reason = disposableReason()
  if (reason) fail('DEMO_TOOLS_DISABLED', `The demo clock is locked: ${reason}.`)
  const cur = Number(await getSetting('demo_clock_offset_hours')) || 0
  const next = input.reset ? 0 : cur + (input.addHours ?? 0)
  await setSetting('demo_clock_offset_hours', String(next))
  if (actorId)
    await audit(
      actorId,
      'clock.advance',
      'SETTING',
      'demo_clock_offset_hours',
      { hours: cur },
      { hours: next },
    )
  await track('demo_clock_changed', { addHours: input.reset ? -cur : input.addHours }, { userId: actorId })
  return { offsetHours: next, now: (await now()).toISOString() }
}
