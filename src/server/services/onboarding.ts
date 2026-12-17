import { z } from 'zod'
import { db } from '../db'
import { now } from '../clock'
import { track } from '../events'
import { notifier } from '../adapters/notifications'
import { fail } from '@/lib/errors'
import { monthKey } from '@/lib/dates'
import { payToMinor } from '@/lib/money'
import { CandidateStep1, CandidateStep2, CandidateStep3, CompanySetup } from '@/lib/schemas/onboarding'
import { ENTITY_TYPES } from '@/lib/verification-rules'
import { emailDomain, isFreeMail } from './auth'
import { refreshStrength } from './candidate'
import { slugify } from '../seed/catalog'
import type { SessionUser } from '../auth/session'

export async function onboardingState(user: SessionUser) {
  if (user.role === 'CANDIDATE') {
    const profile = await db.candidateProfile.findUnique({
      where: { userId: user.id },
      include: { skills: { include: { skill: true } } },
    })
    const step = !profile ? 1 : profile.skills.length === 0 ? 2 : 3
    return { role: user.role, step, draft: profile }
  }
  const domain = emailDomain(user.email)
  const existing = await db.company.findUnique({ where: { domain } })
  const owner = existing
    ? await db.companyMember.findFirst({
        where: { companyId: existing.id, memberRole: 'OWNER' },
        include: { user: true },
      })
    : null
  return {
    role: user.role,
    step: 1,
    domain,
    freeMail: isFreeMail(user.email),
    taken: existing
      ? {
          companyId: existing.id,
          companyName: existing.displayName,
          ownerName: owner?.user.fullName ?? 'the owner',
        }
      : null,
  }
}

export async function saveCandidateStep(user: SessionUser, step: number, raw: unknown) {
  const t = await now()
  if (step === 1) {
    const v = CandidateStep1.parse(raw)
    const data = {
      firstName: v.firstName,
      lastName: v.lastName,
      currentTitle: v.currentTitle,
      roleFamily: v.roleFamily,
      yearsExperience: v.yearsExperience,
      city: v.city,
      country: v.country,
      openToCountries: v.openTo === 'BOTH' ? ['IN', 'AE'] : [v.openTo],
      expectedPayCurrency: v.country === 'AE' ? 'AED' : 'INR',
      expectedPayPeriod: v.country === 'AE' ? 'MONTH' : 'YEAR',
    }
    await db.candidateProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data, lastActiveAt: t },
      update: data,
    })
    await db.user.update({
      where: { id: user.id },
      data: { onboardingStep: 'PROFILE', country: v.country, fullName: `${v.firstName} ${v.lastName}` },
    })
    await track(
      'onboarding_step_completed',
      { role: 'CANDIDATE', step },
      { userId: user.id, role: user.role },
    )
    return { nextStep: 2 }
  }
  const profile = await db.candidateProfile.findUnique({ where: { userId: user.id } })
  if (!profile) return fail('VALIDATION', 'Start with step 1.')
  if (step === 2) {
    const v = CandidateStep2.parse(raw)
    await db.$transaction([
      db.candidateSkill.deleteMany({
        where: { candidateId: profile.id, skillId: { notIn: v.skills.map((s) => s.skillId) } },
      }),
      ...v.skills.map((s) =>
        db.candidateSkill.upsert({
          where: { candidateId_skillId: { candidateId: profile.id, skillId: s.skillId } },
          create: { candidateId: profile.id, skillId: s.skillId, level: s.level, years: s.years },
          update: { level: s.level, years: s.years },
        }),
      ),
    ])
    await track(
      'onboarding_step_completed',
      { role: 'CANDIDATE', step },
      { userId: user.id, role: user.role },
    )
    return { nextStep: 3 }
  }
  if (step === 3) {
    const v = CandidateStep3.parse(raw)
    const period = v.payCurrency === 'INR' ? 'YEAR' : 'MONTH'
    await db.candidateProfile.update({
      where: { id: profile.id },
      data: {
        expectedPayMinor:
          v.payCurrency === 'INR'
            ? payToMinor(v.payAmount, 'INR', 'LPA')
            : payToMinor(v.payAmount, 'AED', 'MONTH'),
        expectedPayCurrency: v.payCurrency,
        expectedPayPeriod: period,
        noticePeriodDays: v.noticePeriodDays,
        workModes: v.workModes,
        visibility: 'DRAFT',
      },
    })
    await refreshStrength(profile.id)
    await db.user.update({ where: { id: user.id }, data: { onboardingStep: 'DONE' } })
    await track(
      'onboarding_completed',
      { role: 'CANDIDATE', totalDurationSec: Math.round((t.getTime() - user.createdAt.getTime()) / 1000) },
      { userId: user.id, role: user.role },
    )
    return { redirectTo: '/c/pitch' }
  }
  return fail('VALIDATION', 'Unknown step.')
}

export async function saveForLater(user: SessionUser, step: number) {
  await db.user.update({ where: { id: user.id }, data: { onboardingStep: 'PROFILE' } })
  await track('onboarding_saved_for_later', { step }, { userId: user.id, role: user.role })
  return { redirectTo: '/c/home' }
}

function currencyFor(country: string) {
  return country === 'AE' ? 'AED' : 'INR'
}

export async function completeCompanySetup(user: SessionUser, raw: z.input<typeof CompanySetup>) {
  const v = CompanySetup.parse(raw)
  if (!ENTITY_TYPES[v.country].some((e) => e.value === v.entityType))
    fail('VALIDATION', 'Pick the type of company.')
  const domain = emailDomain(user.email)
  if (isFreeMail(user.email)) fail('FREE_MAIL_DOMAIN', 'Company accounts need a work email.')
  const existing = await db.company.findUnique({ where: { domain } })
  if (existing) {
    const owner = await db.companyMember.findFirst({
      where: { companyId: existing.id, memberRole: 'OWNER' },
      include: { user: true },
    })
    fail('DOMAIN_TAKEN', `${existing.displayName} already uses ${domain}.`, {
      companyId: existing.id,
      companyName: existing.displayName,
      ownerName: owner?.user.fullName,
    })
  }
  const t = await now()
  const free = await db.plan.findUniqueOrThrow({ where: { code: 'FREE' } })
  const billingCurrency = currencyFor(v.country)
  let slug = slugify(v.displayName)
  if (await db.company.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`
  const company = await db.$transaction(async (tx) => {
    const c = await tx.company.create({
      data: {
        legalName: v.legalName,
        displayName: v.displayName,
        slug,
        country: v.country,
        entityType: v.entityType,
        website: v.website,
        domain,
        city: v.city,
        sizeBand: v.sizeBand,
        logoMonogram: v.displayName
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
        billingCurrency,
        billingName: v.legalName,
      },
    })
    await tx.companyMember.create({
      data: { companyId: c.id, userId: user.id, memberRole: 'OWNER', hasSeat: true, title: v.title },
    })
    await tx.subscription.create({
      data: {
        companyId: c.id,
        planId: free.id,
        currency: billingCurrency,
        currentPeriodStart: new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1)),
        currentPeriodEnd: new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1) - 1000),
      },
    })
    await tx.unlockLedger.create({
      data: { companyId: c.id, delta: 5, bucket: 'PLAN', reason: 'MONTHLY_GRANT', periodKey: monthKey(t) },
    })
    await tx.user.update({ where: { id: user.id }, data: { onboardingStep: 'DONE' } })
    return c
  })
  await track(
    'company_created',
    { country: v.country, entityType: v.entityType, sizeBand: v.sizeBand },
    { userId: user.id, companyId: company.id, role: user.role },
  )
  await track('onboarding_completed', { role: 'RECRUITER' }, { userId: user.id, role: user.role })
  return company
}

export async function joinCompany(user: SessionUser, companyId: string) {
  const company = await db.company.findUnique({ where: { id: companyId } })
  if (!company || company.domain !== emailDomain(user.email))
    return fail('FORBIDDEN', 'You can only join the company that uses your email domain.')
  if (user.workspace === 'LIVE') {
    // Verified companies: a matching domain only lets you ask. The owner or an admin decides.
    await db.companyMember.upsert({
      where: { companyId_userId: { companyId, userId: user.id } },
      create: {
        companyId,
        userId: user.id,
        memberRole: 'HIRING_MANAGER',
        hasSeat: false,
        title: '',
        status: 'REQUESTED',
      },
      update: {},
    })
    const owner = await db.companyMember.findFirst({ where: { companyId, memberRole: 'OWNER' } })
    if (owner)
      await notifier.notify(owner.userId, 'TEAM_JOIN_REQUEST', {
        title: `${user.fullName} asked to join ${company.displayName}`,
        body: `${user.fullName} (${user.email}) asked to join. Approve or decline in Team.`,
        href: '/r/team',
      })
    await track('company_join_requested', { companyId }, { userId: user.id, companyId, role: user.role })
    return { status: 'REQUESTED' as const, redirectTo: '/onboarding/join-requested' }
  }
  await db.companyMember.upsert({
    where: { companyId_userId: { companyId, userId: user.id } },
    create: { companyId, userId: user.id, memberRole: 'HIRING_MANAGER', hasSeat: false, title: '' },
    update: {},
  })
  await db.user.update({ where: { id: user.id }, data: { onboardingStep: 'DONE' } })
  const owner = await db.companyMember.findFirst({ where: { companyId, memberRole: 'OWNER' } })
  if (owner)
    await notifier.notify(owner.userId, 'TEAM_JOINED', {
      title: `${user.fullName} joined ${company.displayName}`,
      body: `${user.fullName} joined as a hiring manager without a seat. Give them a seat in Team if they should request matches.`,
      href: '/r/team',
    })
  await track('company_join_requested', { companyId }, { userId: user.id, companyId, role: user.role })
  return { status: 'JOINED' as const, redirectTo: '/r/home' }
}
