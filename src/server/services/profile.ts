import { db } from '../db'
import { now } from '../clock'
import { track } from '../events'
import { storage } from '../adapters/storage'
import { refreshStrength } from './candidate'
import { fail } from '@/lib/errors'
import { payToMinor } from '@/lib/money'
import type { z } from 'zod'
import type { ExperienceInput, PatchBlock, SkillsInput } from '@/lib/schemas/candidate'

export async function patchBlock(candidateId: string, userId: string, input: z.infer<typeof PatchBlock>) {
  if (input.block === 'private') {
    await db.candidateProfile.update({
      where: { id: candidateId },
      data: {
        phone: input.value.phone || null,
        linkedinUrl: input.value.linkedinUrl || null,
        portfolioUrl: input.value.portfolioUrl || null,
        ...(input.value.hideMedia !== undefined ? { hideMedia: input.value.hideMedia } : {}),
      },
    })
  } else if (input.block === 'basics') {
    const v = input.value
    await db.candidateProfile.update({
      where: { id: candidateId },
      data: {
        currentTitle: v.currentTitle,
        city: v.city,
        noticePeriodDays: v.noticePeriodDays,
        expectedPayCurrency: v.payCurrency,
        expectedPayPeriod: v.payCurrency === 'INR' ? 'YEAR' : 'MONTH',
        expectedPayMinor:
          v.payCurrency === 'INR'
            ? payToMinor(v.payAmount, 'INR', 'LPA')
            : payToMinor(v.payAmount, 'AED', 'MONTH'),
        workModes: v.workModes,
      },
    })
  } else {
    await db.candidateProfile.update({
      where: { id: candidateId },
      data: { [input.block]: input.value || null },
    })
  }
  await db.candidateProfile.update({ where: { id: candidateId }, data: { lastActiveAt: await now() } })
  await track('profile_block_saved', { block: input.block }, { userId, role: 'CANDIDATE' })
  return refreshStrength(candidateId)
}

export async function addExperience(candidateId: string, v: z.infer<typeof ExperienceInput>) {
  await db.experience.create({
    data: {
      candidateId,
      kind: v.kind,
      org: v.org,
      orgDescriptor: v.orgDescriptor,
      title: v.title,
      startDate: new Date(v.startDate),
      endDate: v.endDate ? new Date(v.endDate) : null,
      summary: v.summary,
    },
  })
  return refreshStrength(candidateId)
}

export async function updateExperience(candidateId: string, id: string, v: z.infer<typeof ExperienceInput>) {
  const e = await db.experience.findFirst({ where: { id, candidateId } })
  if (!e) return fail('NOT_FOUND', 'Experience not found.')
  await db.experience.update({
    where: { id },
    data: {
      kind: v.kind,
      org: v.org,
      orgDescriptor: v.orgDescriptor,
      title: v.title,
      startDate: new Date(v.startDate),
      endDate: v.endDate ? new Date(v.endDate) : null,
      summary: v.summary,
    },
  })
  return refreshStrength(candidateId)
}

export async function deleteExperience(candidateId: string, id: string) {
  await db.experience.deleteMany({ where: { id, candidateId } })
  return refreshStrength(candidateId)
}

export async function addCertificate(
  candidateId: string,
  v: { name: string; issuer: string; issuedOn: string; file?: { data: Buffer; ext: string } | null },
) {
  if (v.file && !['pdf', 'jpg', 'jpeg', 'png'].includes(v.file.ext))
    fail('VALIDATION', 'Upload a PDF, JPG or PNG.')
  const cert = await db.certificate.create({
    data: { candidateId, name: v.name, issuer: v.issuer, issuedOn: new Date(v.issuedOn) },
  })
  if (v.file) {
    const key = `certificates/${candidateId}/${cert.id}.${v.file.ext}`
    await storage.putObject(key, v.file.data, 'application/octet-stream')
    await db.certificate.update({ where: { id: cert.id }, data: { fileKey: key } })
  }
  return refreshStrength(candidateId)
}

export async function deleteCertificate(candidateId: string, id: string) {
  await db.certificate.deleteMany({ where: { id, candidateId } })
  return refreshStrength(candidateId)
}

export async function replaceSkills(candidateId: string, skills: z.infer<typeof SkillsInput>) {
  await db.$transaction([
    db.candidateSkill.deleteMany({
      where: { candidateId, skillId: { notIn: skills.map((s) => s.skillId) } },
    }),
    ...skills.map((s) =>
      db.candidateSkill.upsert({
        where: { candidateId_skillId: { candidateId, skillId: s.skillId } },
        create: { candidateId, skillId: s.skillId, level: s.level, years: s.years },
        update: { level: s.level, years: s.years },
      }),
    ),
  ])
  return refreshStrength(candidateId)
}

export async function blockCompany(candidateId: string, companyId: string, userId: string) {
  await db.blockedCompany.upsert({
    where: { candidateId_companyId: { candidateId, companyId } },
    create: { candidateId, companyId },
    update: {},
  })
  await track('company_blocked', { companyId }, { userId, role: 'CANDIDATE' })
}

export async function unblockCompany(candidateId: string, companyId: string) {
  await db.blockedCompany.deleteMany({ where: { candidateId, companyId } })
}

export async function exportData(userId: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } })
  const profile = await db.candidateProfile.findUnique({
    where: { userId },
    include: {
      skills: { include: { skill: true } },
      experiences: true,
      certificates: true,
      pitches: true,
      assessments: { include: { items: { omit: { correctIndex: true } } } },
      matches: { include: { messages: true } },
    },
  })
  await track('data_exported', {}, { userId, role: 'CANDIDATE' })
  return {
    exportedAt: (await now()).toISOString(),
    user: { email: user.email, fullName: user.fullName, country: user.country },
    profile,
  }
}

export async function deleteAccount(userId: string) {
  const t = await now()
  const p = await db.candidateProfile.findUnique({ where: { userId } })
  if (p) {
    await db.candidateProfile.update({ where: { id: p.id }, data: { visibility: 'DRAFT' } })
    await db.match.updateMany({ where: { candidateId: p.id, status: 'REQUESTED' }, data: { respondBy: t } })
    // Their contact details and résumé close with the account, for companies they already spoke to as well.
    await db.match.updateMany({
      where: { candidateId: p.id, status: { in: ['ACTIVE', 'CLOSED', 'EXPIRED'] } },
      data: { status: 'CLOSED', closedAt: t, closedReason: 'CANDIDATE_WITHDREW' },
    })
    await db.selectPermission.updateMany({
      where: { candidateId: p.id, status: { in: ['GRANTED', 'PENDING'] } },
      data: { status: 'REVOKED', revokedAt: t, actorId: userId },
    })
  }
  await db.user.update({ where: { id: userId }, data: { deletedAt: t, status: 'SUSPENDED' } })
}

/** File types a candidate can upload, checked by content as well as by name. */
const FILE_RULES = {
  resume: { maxMb: 4, ext: 'pdf', type: 'application/pdf', signature: [Buffer.from('%PDF-')] },
  photo: {
    maxMb: 3,
    ext: 'jpg',
    type: 'image/jpeg',
    signature: [Buffer.from([0xff, 0xd8, 0xff]), Buffer.from([0x89, 0x50, 0x4e, 0x47])],
  },
} as const

export async function saveCandidateFile(
  candidateId: string,
  userId: string,
  kind: keyof typeof FILE_RULES,
  data: Buffer,
) {
  const rule = FILE_RULES[kind]
  if (data.length > rule.maxMb * 1024 * 1024) fail('TOO_LARGE', `Keep the file under ${rule.maxMb} MB.`)
  if (!rule.signature.some((m) => data.subarray(0, m.length).equals(m)))
    fail('VALIDATION', kind === 'resume' ? 'Upload your résumé as a PDF.' : 'Upload a JPG or PNG photo.')
  const p = await db.candidateProfile.findUniqueOrThrow({ where: { id: candidateId } })
  const png = kind === 'photo' && data[0] === 0x89
  const key = `${kind === 'resume' ? 'resumes' : 'photos'}/${candidateId}/${Date.now()}.${png ? 'png' : rule.ext}`
  await storage.putObject(key, data, png ? 'image/png' : rule.type)
  const old = kind === 'resume' ? p.resumeKey : p.photoKey
  await db.candidateProfile.update({
    where: { id: candidateId },
    data: kind === 'resume' ? { resumeKey: key } : { photoKey: key },
  })
  // Replaced files are deleted, not just unlinked. Sample résumés (fixtures) are left alone.
  if (
    old &&
    !old.startsWith('fixtures/') &&
    old.startsWith(`${kind === 'resume' ? 'resumes' : 'photos'}/${candidateId}/`)
  )
    await storage.delete(old).catch(() => undefined)
  await refreshStrength(candidateId)
  await track(`candidate_${kind}_uploaded`, { sizeKb: Math.round(data.length / 1024) }, { userId })
  return { key }
}

export async function removeCandidateFile(candidateId: string, kind: 'resume' | 'photo') {
  const p = await db.candidateProfile.findUniqueOrThrow({ where: { id: candidateId } })
  const old = kind === 'resume' ? p.resumeKey : p.photoKey
  await db.candidateProfile.update({
    where: { id: candidateId },
    data: kind === 'resume' ? { resumeKey: null } : { photoKey: null },
  })
  if (old && !old.startsWith('fixtures/')) await storage.delete(old).catch(() => undefined)
  return { removed: true }
}
