import { db, json } from '../db'
import { currentWorkspace } from '../workspace'
import { now, addHours } from '../clock'
import { track } from '../events'
import { audit } from '../audit'
import { verifier } from '../adapters/verification'
import { notifier, notifyMany } from '../adapters/notifications'
import { adminUserIds, ownerOf } from './company'
import { refundUnlock } from './ledger'
import { postSystem } from './matching'
import { fail } from '@/lib/errors'
import { FREE_MAIL } from '@/lib/types'
import { fieldsFor, formatError, namesMatch, POINTS, tierFor, type FieldKey } from '@/lib/verification-rules'

export type Inputs = Partial<Record<FieldKey, string>>
type CheckResult = {
  kind: string
  result: 'PASS' | 'FAIL' | 'NOT_FOUND' | 'SKIPPED' | 'ERROR'
  points: number
  detail: Record<string, unknown>
}

const REGISTRY = ['GSTIN', 'MCA', 'TRADE_LICENCE', 'DUNS', 'DPIIT', 'UDYAM', 'REGISTRY']

export function normaliseInputs(raw: Record<string, unknown>): Inputs {
  const out: Inputs = {}
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v !== 'string' || !v.trim()) continue
    out[k as FieldKey] = ['licenceAuthority', 'parentCompanyName', 'linkedinUrl', 'registryCountry'].includes(
      k,
    )
      ? v.trim()
      : v.trim().toUpperCase()
  }
  return out
}

export function validateInputs(country: string, entityType: string, inputs: Inputs) {
  const errors: Record<string, string> = {}
  for (const f of fieldsFor(country, entityType)) {
    const v = inputs[f.key]
    if (!v) {
      if (f.required) errors[f.key] = `Enter the ${f.label}.`
      continue
    }
    const e = formatError(f.key, v)
    if (e) errors[f.key] = e
  }
  if (entityType === 'STARTUP_DPIIT' && !inputs.gstin && !inputs.cin) errors.gstin = 'Enter a GSTIN or a CIN.'
  return errors
}

async function runChecks(
  company: { country: string; entityType: string; legalName: string; domain: string },
  ownerEmail: string,
  inputs: Inputs,
  caseId: string,
): Promise<CheckResult[]> {
  const pts = company.country === 'IN' ? POINTS.IN : POINTS.AE
  const emailDomain = ownerEmail.split('@')[1]?.toLowerCase() ?? ''
  const tasks: Promise<CheckResult>[] = []
  tasks.push(
    Promise.resolve({
      kind: 'EMAIL_DOMAIN',
      result: !FREE_MAIL.includes(emailDomain) && emailDomain === company.domain ? 'PASS' : 'FAIL',
      points: 0,
      detail: { domain: emailDomain },
    }),
  )
  tasks.push(
    verifier.checkDomain(company.domain).then((d) => ({
      kind: 'DNS',
      result: d.exists ? (d.ageDays >= 90 ? 'PASS' : 'FAIL') : 'NOT_FOUND',
      points: d.exists && d.ageDays >= 90 ? 10 : 0,
      detail: { registered: d.registered, ageDays: d.ageDays },
    })),
  )
  if (inputs.gstin)
    tasks.push(
      verifier.checkGstin(inputs.gstin).then((r) => {
        if (!r.found)
          return {
            kind: 'GSTIN',
            result: 'NOT_FOUND',
            points: 0,
            detail: { gstin: inputs.gstin },
          } as CheckResult
        const nameOk = namesMatch(r.legalName, company.legalName)
        const active = r.status === 'ACTIVE'
        return {
          kind: 'GSTIN',
          result: active && nameOk ? 'PASS' : 'FAIL',
          points: active && nameOk ? POINTS.IN.GSTIN : 0,
          detail: {
            status: r.status,
            legalName: r.legalName,
            state: r.state,
            pan: r.pan,
            nameMatches: nameOk,
          },
        } as CheckResult
      }),
    )
  const corp = inputs.cin ?? inputs.llpin
  if (corp)
    tasks.push(
      verifier.checkMca(corp).then((r) => {
        if (!r.found)
          return { kind: 'MCA', result: 'NOT_FOUND', points: 0, detail: { number: corp } } as CheckResult
        const active = r.status === 'ACTIVE'
        return {
          kind: 'MCA',
          result: active ? 'PASS' : 'FAIL',
          points: active ? POINTS.IN.MCA : 0,
          detail: {
            status: r.status,
            name: r.name,
            incorporated: r.incorporated,
            foreignSubsidiary: !!r.foreignSubsidiary,
            parent: r.parent,
          },
        } as CheckResult
      }),
    )
  if (inputs.pan) {
    const fromGstin = inputs.gstin ? inputs.gstin.slice(2, 12) : null
    tasks.push(
      verifier.checkPan(inputs.pan).then((r) => {
        const matches = fromGstin ? fromGstin === inputs.pan : r.found
        return {
          kind: 'PAN',
          result: matches ? 'PASS' : 'FAIL',
          points: matches ? POINTS.IN.PAN : 0,
          detail: { pan: inputs.pan, panInGstin: fromGstin, matches },
        } as CheckResult
      }),
    )
  }
  if (inputs.dpiitNumber)
    tasks.push(
      verifier.checkDpiit(inputs.dpiitNumber).then(
        (r) =>
          ({
            kind: 'DPIIT',
            result: r.found ? 'PASS' : 'NOT_FOUND',
            points: r.found ? POINTS.IN.DPIIT : 0,
            detail: r.found ? { name: r.name, validTo: r.validTo } : {},
          }) as CheckResult,
      ),
    )
  if (inputs.udyamNumber)
    tasks.push(
      verifier.checkUdyam(inputs.udyamNumber).then(
        (r) =>
          ({
            kind: 'UDYAM',
            result: r.found ? 'PASS' : 'NOT_FOUND',
            points: r.found ? POINTS.IN.UDYAM : 0,
            detail: r.found ? { name: r.name } : {},
          }) as CheckResult,
      ),
    )
  if (inputs.linkedinUrl)
    tasks.push(
      verifier.checkLinkedIn(inputs.linkedinUrl).then((r) => {
        const ok = r.found && r.employees > 10 && r.domain === company.domain
        return {
          kind: 'LINKEDIN',
          result: !r.found ? 'NOT_FOUND' : ok ? 'PASS' : 'FAIL',
          points: ok ? pts.LINKEDIN : 0,
          detail: r.found ? { employees: r.employees, domain: r.domain } : {},
        } as CheckResult
      }),
    )
  if (inputs.tradeLicenceNumber)
    tasks.push(
      verifier.checkTradeLicence(inputs.tradeLicenceNumber, inputs.licenceAuthority ?? '').then(async (r) => {
        if (!r.found)
          return {
            kind: 'TRADE_LICENCE',
            result: 'NOT_FOUND',
            points: 0,
            detail: { number: inputs.tradeLicenceNumber, authority: inputs.licenceAuthority },
          } as CheckResult
        const expired = new Date(r.expiresOn) < (await now())
        const ok = r.status === 'ACTIVE' && !expired
        return {
          kind: 'TRADE_LICENCE',
          result: ok ? 'PASS' : 'FAIL',
          points: ok ? POINTS.AE.TRADE_LICENCE : 0,
          detail: {
            status: expired ? 'EXPIRED' : r.status,
            name: r.name,
            authority: r.authority,
            expiresOn: r.expiresOn,
          },
        } as CheckResult
      }),
    )
  if (inputs.duns)
    tasks.push(
      verifier.checkDuns(inputs.duns).then((r) => {
        const ok = r.found && namesMatch(r.name, company.legalName)
        return {
          kind: 'DUNS',
          result: !r.found ? 'NOT_FOUND' : ok ? 'PASS' : 'FAIL',
          points: ok ? POINTS.AE.DUNS : 0,
          detail: r.found ? { name: r.name, city: r.city, country: r.country } : {},
        } as CheckResult
      }),
    )
  if (inputs.registryNumber)
    tasks.push(
      Promise.resolve({
        kind: 'REGISTRY',
        result: 'NOT_FOUND',
        points: 0,
        detail: { number: inputs.registryNumber, country: inputs.registryCountry },
      } as CheckResult),
    )
  const results = await Promise.all(tasks)
  if (company.entityType === 'MNC_SUBSIDIARY' || inputs.parentDuns) {
    const mca = results.find((r) => r.kind === 'MCA')
    let parent: CheckResult = {
      kind: 'MNC_PARENT',
      result: 'NOT_FOUND',
      points: 0,
      detail: { parent: inputs.parentCompanyName },
    }
    if (inputs.parentDuns) {
      const d = await verifier.checkDuns(inputs.parentDuns)
      if (d.found)
        parent = {
          kind: 'MNC_PARENT',
          result: 'PASS',
          points: pts.MNC_PARENT,
          detail: { parent: d.name, city: d.city, country: d.country },
        }
    } else if (mca?.detail.foreignSubsidiary) {
      parent = {
        kind: 'MNC_PARENT',
        result: 'PASS',
        points: pts.MNC_PARENT,
        detail: { parent: mca.detail.parent },
      }
    }
    results.push(parent)
  }
  void caseId
  return results
}

export function flagsFor(results: CheckResult[], extra: { duplicateGstin: boolean; openReports: number }) {
  const flags: string[] = []
  const g = results.find((r) => r.kind === 'GSTIN')
  if (g && g.result === 'FAIL') {
    if (g.detail.status === 'CANCELLED') flags.push('GSTIN_CANCELLED')
    else if (g.detail.status === 'SUSPENDED') flags.push('GSTIN_SUSPENDED')
    else if (g.detail.nameMatches === false) flags.push('NAME_MISMATCH')
  }
  const m = results.find((r) => r.kind === 'MCA')
  if (m && m.result === 'FAIL')
    flags.push(m.detail.status === 'DORMANT' ? 'COMPANY_DORMANT' : 'COMPANY_STRUCK_OFF')
  if (results.some((r) => r.kind === 'PAN' && r.result === 'FAIL')) flags.push('PAN_MISMATCH')
  if (results.some((r) => r.kind === 'DNS' && r.result === 'FAIL')) flags.push('DOMAIN_TOO_NEW')
  if (results.some((r) => r.kind === 'TRADE_LICENCE' && r.detail.status === 'EXPIRED'))
    flags.push('LICENCE_EXPIRED')
  const reg = results.filter((r) => REGISTRY.includes(r.kind))
  if (!reg.length || reg.every((r) => r.result === 'NOT_FOUND' || r.result === 'SKIPPED'))
    flags.push('ALL_NOT_FOUND')
  if (extra.duplicateGstin) flags.push('DUPLICATE_GSTIN')
  if (extra.openReports >= 2) flags.push('REPORTED_BY_CANDIDATES')
  if (results.some((r) => r.result === 'ERROR')) flags.push('CHECK_ERROR')
  return flags
}

export async function currentCase(companyId: string) {
  return db.verificationCase.findFirst({
    where: { companyId },
    orderBy: { submittedAt: 'desc' },
    include: { checks: { orderBy: { createdAt: 'asc' } } },
  })
}

async function evaluate(caseId: string, forceReview = false) {
  const vc = await db.verificationCase.findUniqueOrThrow({
    where: { id: caseId },
    include: { company: true },
  })
  const owner = await db.user.findUniqueOrThrow({ where: { id: vc.submittedById } })
  const inputs = json<Inputs>(vc.inputs, {})
  // Registry checks here are sample lookups. A verified company is only ever reviewed by a person at MIYO,
  // who records where they saw the proof; nothing is auto-passed or scored from made-up registry answers.
  const live = (await currentWorkspace()) === 'LIVE'
  const results = live ? [] : await runChecks(vc.company, owner.email, inputs, caseId)
  const dup = inputs.gstin
    ? (
        await db.verificationCase.findMany({
          where: { companyId: { not: vc.companyId } },
          select: { inputs: true },
        })
      ).some((c) => json<Inputs>(c.inputs, {}).gstin === inputs.gstin)
    : false
  const openReports = await db.report.count({
    where: { targetType: 'COMPANY', targetId: vc.companyId, status: 'OPEN' },
  })
  const flags = flagsFor(results, { duplicateGstin: dup, openReports })
  const score = Math.min(
    100,
    results.reduce((s, r) => s + r.points, 0),
  )
  const tier = tierFor(score)
  const t = await now()
  await db.verificationCheck.deleteMany({ where: { caseId } })
  for (const r of results)
    await db.verificationCheck.create({
      data: {
        caseId,
        kind: r.kind,
        result: r.result,
        points: r.points,
        detail: r.detail as object,
        checkedAt: t,
      },
    })
  const pass = !live && !forceReview && !flags.length && score >= 40
  await db.verificationCase.update({
    where: { id: caseId },
    data: { score, tierComputed: tier, redFlags: flags, status: pass ? 'AUTO_PASSED' : 'MANUAL_REVIEW' },
  })
  if (pass) {
    await db.company.update({
      where: { id: vc.companyId },
      data: { verificationStatus: 'VERIFIED', trustTier: tier, trustScore: score },
    })
    await notifier.notify(vc.submittedById, 'VERIFICATION_DECIDED', {
      title: 'Company verified',
      body: `Verified. Your ${tier === 'TRUSTED' ? 'Trusted' : 'Verified'} badge is live on every role.`,
      href: '/r/company',
    })
    await track('verification_auto_passed', { tier }, { companyId: vc.companyId })
  } else {
    const keep = vc.company.verificationStatus === 'VERIFIED'
    if (!keep)
      await db.company.update({
        where: { id: vc.companyId },
        data: { verificationStatus: live ? 'PENDING' : 'MANUAL_REVIEW', trustScore: score },
      })
    await notifyMany(await adminUserIds(), 'VERIFICATION_TO_REVIEW', {
      title: 'Verification to review',
      body: live
        ? `${vc.company.displayName} submitted company details for manual review.`
        : `${vc.company.displayName}: score ${score}${flags.length ? `, ${flags.join(', ')}` : ''}.`,
      href: `/admin/verification/${caseId}`,
    })
    await track('verification_manual_review', { flags }, { companyId: vc.companyId })
  }
  for (const r of results)
    await track('verification_check_result', { kind: r.kind, result: r.result }, { companyId: vc.companyId })
  await track(
    'verification_submitted',
    { country: vc.company.country, entityType: vc.company.entityType, score, tier, flags },
    { userId: vc.submittedById, companyId: vc.companyId },
  )
  return currentCase(vc.companyId)
}

export async function submitVerification(
  company: { id: string; country: string; entityType: string; verificationStatus: string },
  userId: string,
  raw: Record<string, unknown>,
) {
  const last = await currentCase(company.id)
  const t = await now()
  if (last && ['PENDING', 'MANUAL_REVIEW'].includes(last.status))
    fail('CASE_OPEN', 'Your case is already with a MIYO reviewer.')
  if (last?.status === 'REJECTED' && last.decidedAt && addHours(last.decidedAt, 7 * 24) > t)
    fail(
      'RESUBMIT_LOCKED',
      `You can resubmit from ${addHours(last.decidedAt, 7 * 24).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}.`,
      { availableAt: addHours(last.decidedAt, 7 * 24).toISOString() },
    )
  const inputs = normaliseInputs(raw)
  const errors = validateInputs(company.country, company.entityType, inputs)
  if (Object.keys(errors).length) fail('VALIDATION', Object.values(errors)[0], { fields: errors })
  const vc = await db.verificationCase.create({
    data: { companyId: company.id, submittedById: userId, inputs, status: 'PENDING', submittedAt: t },
  })
  if (company.verificationStatus !== 'VERIFIED')
    await db.company.update({ where: { id: company.id }, data: { verificationStatus: 'PENDING' } })
  await track(
    'verification_started',
    { country: company.country, entityType: company.entityType },
    { userId, companyId: company.id },
  )
  return evaluate(vc.id)
}

export async function respondToInfo(
  companyId: string,
  userId: string,
  caseId: string,
  raw: { inputs?: Record<string, unknown>; message?: string },
) {
  const vc = await db.verificationCase.findFirst({
    where: { id: caseId, companyId },
    include: { company: true },
  })
  if (!vc || vc.status !== 'INFO_REQUESTED')
    return fail('CONFLICT', 'This case is not waiting for information.')
  const inputs = raw.inputs
    ? { ...json<Inputs>(vc.inputs, {}), ...normaliseInputs(raw.inputs) }
    : json<Inputs>(vc.inputs, {})
  const errors = validateInputs(vc.company.country, vc.company.entityType, inputs)
  if (Object.keys(errors).length) fail('VALIDATION', Object.values(errors)[0], { fields: errors })
  await db.verificationCase.update({
    where: { id: caseId },
    data: { inputs, ownerResponse: raw.message?.trim() || vc.ownerResponse, status: 'PENDING' },
  })
  await track('verification_info_responded', {}, { userId, companyId })
  return evaluate(caseId, true)
}

export async function addDocument(
  companyId: string,
  caseId: string,
  file: { data: Buffer; ext: string; name: string },
  put: (k: string, d: Buffer) => Promise<void>,
) {
  const vc = await db.verificationCase.findFirst({ where: { id: caseId, companyId } })
  if (!vc) return fail('NOT_FOUND', 'Case not found.')
  if (!['pdf', 'jpg', 'jpeg', 'png'].includes(file.ext)) fail('VALIDATION', 'Upload a PDF, JPG or PNG.')
  const key = `verification/${caseId}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`
  await put(key, file.data)
  const docs = [
    ...json<{ key: string; name: string; at: string }[]>(vc.documents, []),
    { key, name: file.name, at: (await now()).toISOString() },
  ]
  await db.verificationCase.update({ where: { id: caseId }, data: { documents: docs } })
  return docs
}

export async function adminDecide(
  adminId: string,
  caseId: string,
  action: 'APPROVE' | 'REQUEST_INFO' | 'REJECT' | 'START_REVIEW',
  tier?: string,
  message?: string,
  evidenceRef?: string,
) {
  const vc = await db.verificationCase.findUnique({ where: { id: caseId }, include: { company: true } })
  if (!vc) return fail('NOT_FOUND', 'Case not found.')
  const live = (await currentWorkspace()) === 'LIVE'
  if (action === 'START_REVIEW') {
    if (!['PENDING', 'MANUAL_REVIEW'].includes(vc.status)) fail('CONFLICT', 'This case is not waiting.')
    await db.verificationCase.update({
      where: { id: caseId },
      data: { status: 'MANUAL_REVIEW', reviewerId: adminId },
    })
    await db.company.update({ where: { id: vc.companyId }, data: { verificationStatus: 'MANUAL_REVIEW' } })
    await audit(adminId, 'verification.start_review', 'VERIFICATION_CASE', caseId)
    return { status: action }
  }
  if (live && action === 'APPROVE' && !evidenceRef?.trim())
    fail('NOTE_REQUIRED', 'Record where you saw the proof: a registry search, document or call reference.')
  if (action !== 'APPROVE' && !message?.trim())
    fail(
      'NOTE_REQUIRED',
      action === 'REJECT' ? 'Give a reason for the rejection.' : 'Write what you need from the company.',
    )
  const t = await now()
  const before = {
    status: vc.status,
    companyStatus: vc.company.verificationStatus,
    tier: vc.company.trustTier,
  }
  if (action === 'APPROVE') {
    const final = tier ?? vc.tierComputed
    await db.verificationCase.update({
      where: { id: caseId },
      data: {
        status: 'APPROVED',
        tierFinal: final,
        decidedById: adminId,
        reviewerId: adminId,
        evidenceRef: evidenceRef?.trim() || null,
        decidedAt: t,
        adminNote: message?.trim() || null,
      },
    })
    await db.company.update({
      where: { id: vc.companyId },
      data: { verificationStatus: 'VERIFIED', trustTier: final, trustScore: vc.score },
    })
  } else if (action === 'REQUEST_INFO') {
    await db.verificationCase.update({
      where: { id: caseId },
      data: {
        status: 'INFO_REQUESTED',
        infoRequest: message!.trim(),
        decidedById: adminId,
        reviewerId: adminId,
        decidedAt: t,
      },
    })
    await db.company.update({ where: { id: vc.companyId }, data: { verificationStatus: 'MANUAL_REVIEW' } })
  } else {
    await db.verificationCase.update({
      where: { id: caseId },
      data: {
        status: 'REJECTED',
        adminNote: message!.trim(),
        decidedById: adminId,
        reviewerId: adminId,
        evidenceRef: evidenceRef?.trim() || null,
        decidedAt: t,
      },
    })
    await db.company.update({
      where: { id: vc.companyId },
      data: { verificationStatus: 'REJECTED', trustTier: 'NONE' },
    })
    await db.role.updateMany({
      where: { companyId: vc.companyId, status: 'OPEN' },
      data: { status: 'PAUSED' },
    })
  }
  const owner = await ownerOf(vc.companyId)
  if (owner) {
    const body =
      action === 'APPROVE'
        ? `Verified. Your ${(tier ?? vc.tierComputed) === 'TRUSTED' ? 'Trusted' : (tier ?? vc.tierComputed) === 'BASIC' ? 'Basic' : 'Verified'} badge is live on every role.`
        : action === 'REQUEST_INFO'
          ? `The MIYO desk needs more information: "${message!.trim()}"`
          : `Verification was not approved: "${message!.trim()}" Write to beta@miyoglobal.com if you think this is wrong.`
    await notifier.notify(owner.userId, 'VERIFICATION_DECIDED', {
      title:
        action === 'APPROVE'
          ? 'Company verified'
          : action === 'REQUEST_INFO'
            ? 'Information requested'
            : 'Verification not approved',
      body,
      href: '/r/company/verify',
    })
  }
  await audit(
    adminId,
    `verification.${action === 'APPROVE' ? 'approve' : action === 'REJECT' ? 'reject' : 'request_info'}`,
    'VERIFICATION_CASE',
    caseId,
    before,
    { action, tier, message, evidenceRef },
  )
  await track(
    'verification_decided',
    {
      action,
      tier: tier ?? vc.tierComputed,
      hoursInQueue: Math.round((t.getTime() - vc.submittedAt.getTime()) / 36e5),
    },
    { userId: adminId, companyId: vc.companyId },
  )
  return { status: action }
}

export async function rerun(adminId: string, caseId: string) {
  const vc = await db.verificationCase.findUnique({ where: { id: caseId } })
  if (!vc) return fail('NOT_FOUND', 'Case not found.')
  await audit(adminId, 'verification.rerun', 'VERIFICATION_CASE', caseId)
  return evaluate(caseId)
}

export async function revokeCompany(adminId: string, companyId: string, reason: string) {
  if (!reason.trim()) fail('NOTE_REQUIRED', 'Give a reason.')
  const c = await db.company.findUniqueOrThrow({ where: { id: companyId } })
  const t = await now()
  const live = (await currentWorkspace()) === 'LIVE'
  await db.company.update({
    where: { id: companyId },
    data: {
      verificationStatus: live ? 'SUSPENDED' : 'REJECTED',
      trustTier: 'NONE',
      adminPauseNote: reason.trim(),
    },
  })
  await db.role.updateMany({ where: { companyId, status: 'OPEN' }, data: { status: 'PAUSED' } })
  const pending = await db.match.findMany({
    where: { companyId, status: 'REQUESTED' },
    include: { candidate: true },
  })
  for (const m of pending) {
    await db.match.update({
      where: { id: m.id },
      data: { status: 'CLOSED', closedReason: 'VERIFICATION_REVOKED', closedAt: t },
    })
    await refundUnlock(m, 'COMPANY_REVOKED')
    await notifier.notify(m.candidate.userId, 'MATCH_WITHDRAWN', {
      title: 'Request withdrawn',
      body: `${c.displayName}'s request was withdrawn.`,
      href: '/c/matches',
    })
  }
  const active = await db.match.findMany({ where: { companyId, status: 'ACTIVE' } })
  for (const m of active)
    await postSystem(
      m.id,
      `${c.displayName} is no longer verified on MIYO. Take care before sharing documents.`,
    )
  await audit(
    adminId,
    'verification.revoke',
    'COMPANY',
    companyId,
    { status: c.verificationStatus, tier: c.trustTier },
    { status: 'REJECTED', reason },
  )
  await track('verification_revoked', {}, { userId: adminId, companyId })
  return { withdrawn: pending.length }
}
