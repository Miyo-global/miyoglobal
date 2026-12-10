// Idempotent demo seed (SEED_DATA.md). Wipes every table, then writes the exact demo state relative to T.
import { copyFile, mkdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import type { Prisma, PrismaClient } from '@prisma/client'
import { buildVtt, rankPullQuotes } from '@/lib/transcript'
import { monthKey } from '@/lib/dates'
import { taxFor, invoiceNumber } from '@/lib/billing-math'
import { reliabilityFrom } from '@/lib/reliability'
import { fitScore } from '@/lib/fit'
import { payToMinor } from '@/lib/money'
import { CANDIDATES, ADMINS, RECRUITERS } from './people'
import { COMPANIES, PLANS, ROLES, SKILLS, slugify } from './catalog'
import { EXAM_BANK, INTERVIEW_BANK } from './questions'
import { SETTING_DEFAULTS } from '../settings'
import { STORAGE_ROOT } from '../adapters/storage'
import { DEV_ATS_KEY } from '../adapters/ats'

export const RNG_SEED = 20261210
export function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const H = 3600_000
const D = 24 * H
const IST_OFFSET = 5.5 * H
const GST_OFFSET = 4 * H

/** A wall-clock time (hh:mm) `days` days after T in a zone, returned as UTC. */
function atLocal(T: Date, days: number, hh: number, mm: number, offsetMs: number) {
  const local = new Date(T.getTime() + offsetMs + days * D)
  const utc = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), hh, mm) - offsetMs
  return new Date(utc)
}

const TABLES = [
  'outboundWebhook',
  'auditLog',
  'event',
  'report',
  'notification',
  'invoice',
  'payment',
  'checkoutSession',
  'unlockLedger',
  'subscription',
  'plan',
  'selectCandidate',
  'selectRequest',
  'shareLink',
  'matchNote',
  'pipelineEvent',
  'interview',
  'message',
  'match',
  'swipe',
  'roleSkill',
  'role',
  'verificationCheck',
  'verificationCase',
  'companyMember',
  'blockedCompany',
  'assessmentItem',
  'assessment',
  'questionBankItem',
  'pitch',
  'certificate',
  'experience',
  'candidateSkill',
  'candidateProfile',
  'company',
  'skill',
  'user',
  'setting',
] as const

export async function seed(db: PrismaClient, opts: { now?: Date; quiet?: boolean } = {}) {
  const T = opts.now ?? new Date()
  const log = (m: string) => !opts.quiet && console.log(m)
  const rnd = mulberry32(RNG_SEED)

  // ---------- wipe ----------
  for (const t of TABLES) {
    await (db[t] as unknown as { deleteMany: () => Promise<unknown> }).deleteMany()
  }
  await rm(STORAGE_ROOT, { recursive: true, force: true })
  await mkdir(STORAGE_ROOT, { recursive: true })

  // ---------- settings, plans, skills, bank ----------
  for (const [key, value] of Object.entries(SETTING_DEFAULTS))
    await db.setting.create({ data: { key, value } })
  const plans: Record<string, { id: string; unlocks: number }> = {}
  for (const p of PLANS) {
    const row = await db.plan.create({
      data: {
        code: p.code,
        name: p.name,
        priceInrMinor: p.inr,
        priceAedMinor: p.aed,
        unlocksPerMonth: p.unlocks,
        openRoles: p.roles,
        seats: p.seats,
        features: p.features,
      },
    })
    plans[p.code] = { id: row.id, unlocks: p.unlocks }
  }
  const skillId: Record<string, string> = {}
  for (const s of SKILLS) {
    const row = await db.skill.create({
      data: { name: s.name, slug: slugify(s.name), category: s.category, hasExam: !!s.hasExam },
    })
    skillId[s.name] = row.id
  }
  const bankRows: Prisma.QuestionBankItemCreateManyInput[] = []
  for (const [skill, b] of Object.entries(EXAM_BANK)) {
    for (const m of b.mcq)
      bankRows.push({
        skillId: skillId[skill],
        kind: 'MCQ',
        prompt: m.q,
        options: m.o,
        correctIndex: m.a,
        difficulty: m.d,
      })
    for (const t of b.tasks)
      bankRows.push({
        skillId: skillId[skill],
        kind: 'SHORT_TASK',
        prompt: t.q,
        difficulty: 2,
        rubricHints: { keywords: t.keywords },
      })
  }
  for (const [family, qs] of Object.entries(INTERVIEW_BANK)) {
    for (const q of qs)
      bankRows.push({ roleFamily: family, kind: 'VIDEO_QUESTION', prompt: q, difficulty: 2 })
  }
  await db.questionBankItem.createMany({ data: bankRows })

  // ---------- users ----------
  const user: Record<string, string> = {}
  for (const a of ADMINS) {
    const u = await db.user.create({
      data: {
        email: a.email,
        fullName: a.name,
        role: 'ADMIN',
        onboardingStep: 'DONE',
        country: a.country,
        seedKey: a.seedKey,
      },
    })
    user[a.seedKey] = u.id
  }
  for (const r of RECRUITERS) {
    const u = await db.user.create({
      data: {
        email: r.email,
        fullName: r.name,
        role: 'RECRUITER',
        country: r.country,
        seedKey: r.seedKey,
        onboardingStep: r.company ? 'DONE' : 'ROLE_SETUP',
      },
    })
    user[r.seedKey] = u.id
  }
  for (const c of CANDIDATES) {
    const u = await db.user.create({
      data: {
        email: `${c.first}.${c.last}@mail.example`.toLowerCase(),
        fullName: `${c.first} ${c.last}`,
        role: 'CANDIDATE',
        onboardingStep: 'DONE',
        country: c.country,
        seedKey: c.seedKey,
      },
    })
    user[c.seedKey] = u.id
  }
  const sameer = await db.user.create({
    data: {
      email: 'sameer.patel@mail.example',
      fullName: 'Sameer Patel',
      role: 'CANDIDATE',
      onboardingStep: 'ROLE_SETUP',
      country: 'IN',
      seedKey: 'cand-sameer',
    },
  })
  user['cand-sameer'] = sameer.id

  // ---------- companies ----------
  const company: Record<
    string,
    {
      id: string
      displayName: string
      currency: 'INR' | 'AED'
      plan: string
      taxId: string | null
      legal: string
      address: string
      country: string
    }
  > = {}
  const periodStart = new Date(Date.UTC(T.getUTCFullYear(), T.getUTCMonth(), 1))
  const periodEnd = new Date(Date.UTC(T.getUTCFullYear(), T.getUTCMonth() + 1, 1) - 1000)
  for (const c of COMPANIES) {
    const row = await db.company.create({
      data: {
        legalName: c.legalName,
        displayName: c.displayName,
        slug: slugify(c.displayName),
        country: c.country,
        entityType: c.entityType,
        website: c.website,
        domain: c.domain,
        city: c.city,
        sizeBand: c.size,
        about: c.about,
        logoMonogram: c.key,
        verificationStatus: c.status,
        trustTier: c.tier,
        trustScore: c.score,
        billingCurrency: c.currency,
        billingName: c.legalName,
        billingAddress: c.billingAddress,
        taxId: c.taxId,
      },
    })
    company[c.key] = {
      id: row.id,
      displayName: c.displayName,
      currency: c.currency,
      plan: c.plan,
      taxId: c.taxId,
      legal: c.legalName,
      address: c.billingAddress,
      country: c.country,
    }
    await db.subscription.create({
      data: {
        companyId: row.id,
        planId: plans[c.plan].id,
        currency: c.currency,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    })
    const owner = RECRUITERS.find((r) => r.company === c.key && r.memberRole === 'OWNER')!
    const submittedAt = new Date(T.getTime() - (c.key === 'HH' ? 20 * H : 40 * D))
    const vc = await db.verificationCase.create({
      data: {
        companyId: row.id,
        submittedById: user[owner.seedKey],
        status: c.caseStatus,
        inputs: c.inputs,
        score: c.score,
        tierComputed: c.score >= 75 ? 'TRUSTED' : c.score >= 40 ? 'VERIFIED' : 'BASIC',
        tierFinal: c.caseStatus === 'APPROVED' ? c.tier : null,
        redFlags: c.flags,
        submittedAt,
        decidedAt: c.decidedBy ? new Date(submittedAt.getTime() + 5 * H) : null,
        decidedById: c.decidedBy ? user[c.decidedBy] : null,
        checks: {
          create: c.checks.map((k) => ({
            ...k,
            detail: k.detail as Prisma.InputJsonValue,
            checkedAt: submittedAt,
          })),
        },
      },
    })
    if (c.decidedBy) {
      await db.auditLog.create({
        data: {
          actorUserId: user[c.decidedBy],
          action: 'verification.approve',
          targetType: 'VERIFICATION_CASE',
          targetId: vc.id,
          before: { status: 'MANUAL_REVIEW' },
          after: { status: 'APPROVED', tier: c.tier },
          createdAt: new Date(submittedAt.getTime() + 5 * H),
        },
      })
    }
  }
  for (const r of RECRUITERS) {
    if (!r.company) continue
    await db.companyMember.create({
      data: {
        companyId: company[r.company].id,
        userId: user[r.seedKey],
        title: r.title,
        memberRole: r.memberRole,
        hasSeat: r.seat,
      },
    })
  }

  // ---------- roles ----------
  const role: Record<string, { id: string; company: string; title: string; ref: string }> = {}
  for (const r of ROLES) {
    const minor = (n: number) =>
      r.currency === 'INR' ? payToMinor(n, 'INR', 'LPA') : payToMinor(n, 'AED', 'MONTH')
    const row = await db.role.create({
      data: {
        companyId: company[r.company].id,
        createdById:
          user[RECRUITERS.find((x) => x.company === r.company && x.memberRole === 'OWNER')!.seedKey],
        hiringManagerId: user[r.hm],
        ref: r.ref,
        title: r.title,
        roleFamily: r.family,
        seniority: r.seniority,
        city: r.city,
        country: r.country,
        workMode: r.mode,
        payMinMinor: minor(r.pay[0]),
        payMaxMinor: minor(r.pay[1]),
        payCurrency: r.currency,
        payPeriod: r.period,
        noticeMaxDays: r.notice,
        openings: 1,
        summary: r.summary,
        responsibilities: r.resp,
        mustHaves: r.must,
        niceToHaves: r.niceText,
        asyncQuestions: r.async ?? [],
        status: r.status,
        publishedAt: r.status === 'OPEN' ? new Date(T.getTime() - 35 * D) : null,
        createdAt: new Date(T.getTime() - 36 * D),
        skills: {
          create: [
            ...r.req.map(([name, lvl]) => ({ skillId: skillId[name], required: true, minLevel: lvl })),
            ...r.nice.map((name) => ({ skillId: skillId[name], required: false, minLevel: 1 })),
          ],
        },
      },
    })
    role[r.ref] = { id: row.id, company: r.company, title: r.title, ref: r.ref }
  }

  // ---------- candidates ----------
  const cand: Record<string, { id: string; seed: (typeof CANDIDATES)[number] }> = {}
  const hasMedia = existsSync(path.join(process.cwd(), 'public', 'seed-media', 'cand-ananya.mp4'))
  for (const [i, c] of CANDIDATES.entries()) {
    const payMinor =
      c.pay.currency === 'INR'
        ? payToMinor(c.pay.amount, 'INR', 'LPA')
        : payToMinor(c.pay.amount, 'AED', 'MONTH')
    const published = c.visibility === 'PUBLISHED'
    const p = await db.candidateProfile.create({
      data: {
        userId: user[c.seedKey],
        firstName: c.first,
        lastName: c.last,
        headline: c.headline,
        currentTitle: c.title,
        roleFamily: c.family,
        yearsExperience: c.years,
        city: c.city,
        country: c.country,
        openToCountries: c.openTo,
        workModes: c.modes,
        noticePeriodDays: c.notice,
        expectedPayMinor: payMinor,
        expectedPayCurrency: c.pay.currency,
        expectedPayPeriod: c.pay.period,
        employerDisplay: c.employerDisplay,
        whatIBring: c.whatIBring,
        projectProud: c.projectProud,
        myJourney: c.myJourney,
        phone: c.phone,
        linkedinUrl: c.linkedin,
        resumeKey: `resumes/${c.seedKey}.pdf`,
        visibility: c.visibility,
        publishedAt: published ? new Date(T.getTime() - (40 - i) * D) : null,
        lastActiveAt: new Date(T.getTime() - (i % 9) * D),
        skills: {
          create: c.skills.map(([name, level, vb, exam]) => ({
            skillId: skillId[name],
            level,
            years: Math.max(1, Math.min(c.years, level + 1)),
            verifiedBy: vb,
            verifiedAt: vb === 'NONE' ? null : new Date(T.getTime() - 30 * D),
            examScore: vb === 'EXAM' ? (exam ?? null) : null,
          })),
        },
        experiences: {
          create: c.exps.map((e) => ({
            kind: e.kind,
            org: e.org,
            orgDescriptor: e.orgDescriptor,
            title: e.title,
            startDate: new Date(e.from),
            endDate: e.to ? new Date(e.to) : null,
            summary: e.summary,
          })),
        },
      },
    })
    cand[c.seedKey] = { id: p.id, seed: c }

    // Pitch media into local storage.
    const dur = 54 + (i % 7)
    const prompts = [
      { key: 'win', label: '1 · A recent win', startSec: 0, endSec: 20 },
      { key: 'stack', label: '2 · Your stack', startSec: 20, endSec: 40 },
      { key: 'availability', label: '3 · When you can start', startSec: 40, endSec: dur },
    ]
    let videoKey: string | null = null
    let posterKey: string | null = null
    if (hasMedia) {
      videoKey = `pitches/${p.id}/v1.mp4`
      posterKey = `posters/${p.id}/v1.jpg`
      await mkdir(path.join(STORAGE_ROOT, 'pitches', p.id), { recursive: true })
      await mkdir(path.join(STORAGE_ROOT, 'posters', p.id), { recursive: true })
      await copyFile(
        path.join(process.cwd(), 'public', 'seed-media', `${c.seedKey}.mp4`),
        path.join(STORAGE_ROOT, videoKey),
      )
      await copyFile(
        path.join(process.cwd(), 'public', 'seed-media', `${c.seedKey}.jpg`),
        path.join(STORAGE_ROOT, posterKey),
      )
    }
    const transcript = c.transcript.join(' ')
    await db.pitch.create({
      data: {
        candidateId: p.id,
        version: 1,
        status: published ? 'PUBLISHED' : 'SUBMITTED',
        videoKey,
        posterKey,
        durationSec: dur,
        prompts,
        transcript,
        originalTranscript: transcript,
        captionsVtt: buildVtt(c.transcript, prompts),
        pullQuote: c.pullQuote || rankPullQuotes(transcript)[0],
        method: 'RECORD',
        autoChecks: { lengthOk: true, audioOk: true, faceDetected: true, profanity: false },
        submittedAt: published ? new Date(T.getTime() - 45 * D) : new Date(T.getTime() - 3 * H),
        reviewedAt: published ? new Date(T.getTime() - 44 * D) : null,
        reviewedById: published ? user['admin-divya'] : null,
        publishedAt: published ? new Date(T.getTime() - 44 * D) : null,
      },
    })
  }
  const nehaPitch = await db.pitch.findFirstOrThrow({ where: { candidateId: cand['cand-neha'].id } })
  await db.auditLog.create({
    data: {
      actorUserId: user['cand-neha'],
      action: 'pitch.submit',
      targetType: 'PITCH',
      targetId: nehaPitch.id,
      after: { status: 'SUBMITTED' },
      createdAt: new Date(T.getTime() - 3 * H),
    },
  })

  // Certificates: verified ones back CERT skills; one pending for the desk queue.
  const certs: [string, string, string, string, string][] = [
    [
      'cand-mohammed',
      'AWS Certified Solutions Architect – Associate',
      'Amazon Web Services',
      'AWS',
      'VERIFIED',
    ],
    ['cand-priya', 'Microsoft Power BI Data Analyst Associate', 'Microsoft', 'Power BI', 'VERIFIED'],
    ['cand-aisha', 'ISTQB Advanced Level Test Automation Engineering', 'ISTQB', 'Selenium', 'VERIFIED'],
    [
      'cand-meera',
      'Certified Clinical Data Manager',
      'Society for Clinical Data Management',
      'Clinical Data Management',
      'VERIFIED',
    ],
    [
      'cand-lakshmi',
      'Project Management Professional (PMP)',
      'Project Management Institute',
      'Project Management',
      'VERIFIED',
    ],
    ['cand-faisal', 'SAP Certified Associate – Extended Warehouse Management', 'SAP', 'SAP EWM', 'VERIFIED'],
    ['cand-zoya', 'Meta React Native Specialization', 'Meta', 'React', 'PENDING'],
  ]
  for (const [k, name, issuer, skill, status] of certs) {
    await db.certificate.create({
      data: {
        candidateId: cand[k].id,
        name,
        issuer,
        issuedOn: new Date(T.getTime() - 300 * D),
        status,
        skillId: skillId[skill],
        reviewedById: status === 'VERIFIED' ? user['admin-divya'] : null,
      },
    })
  }

  // ---------- assessments ----------
  type A = [string, 'EXAM' | 'INTERVIEW', string, string, number, boolean, number]
  const ASSESS: A[] = [
    ['cand-ananya', 'EXAM', 'React', 'SCORED', 91, true, 12],
    ['cand-ananya', 'EXAM', 'TypeScript', 'SCORED', 84, true, 11],
    ['cand-ananya', 'INTERVIEW', 'Senior React Developer', 'SCORED', 86, true, 10],
    ['cand-mohammed', 'EXAM', 'Kubernetes', 'SCORED', 88, true, 25],
    ['cand-mohammed', 'INTERVIEW', 'DevOps Engineer', 'SCORED', 79, true, 24],
    ['cand-vikram', 'EXAM', 'AWS', 'SCORED', 93, true, 30],
    ['cand-priya', 'EXAM', 'SQL', 'SCORED', 82, true, 28],
    ['cand-rohan', 'EXAM', 'Go', 'SCORED', 77, true, 26],
    ['cand-karthik', 'EXAM', 'React', 'SCORED', 72, true, 20],
    ['cand-karthik', 'EXAM', 'Node.js', 'SCORED', 68, false, 12],
    ['cand-harini', 'EXAM', 'React', 'SCORED', 80, true, 22],
    ['cand-harini', 'INTERVIEW', 'Frontend Engineer', 'SCORED', 74, true, 21],
    ['cand-zoya', 'EXAM', 'React', 'SCORED', 64, false, 15],
    ['cand-aisha', 'INTERVIEW', 'QA Automation Engineer', 'FLAGGED', 81, false, 2],
    ['cand-lakshmi', 'INTERVIEW', 'Localization Project Manager', 'HUMAN_REVIEW', 58, false, 3],
  ]
  const verdict = (s: number) => (s >= 85 ? 'STRONG' : s >= 70 ? 'SOLID' : s >= 50 ? 'MIXED' : 'NEEDS_WORK')
  const bank = await db.questionBankItem.findMany()
  for (const [k, type, target, status, score, published, daysAgo] of ASSESS) {
    const c = cand[k]
    const taken = new Date(T.getTime() - daysAgo * D)
    const isExam = type === 'EXAM'
    const retake =
      k === 'cand-karthik' && target === 'Node.js'
        ? new Date(T.getTime() + 18 * D)
        : new Date(taken.getTime() + (isExam ? 30 : 14) * D)
    let rubric: Prisma.InputJsonValue | undefined
    const items: Prisma.AssessmentItemCreateWithoutAssessmentInput[] = []
    if (isExam) {
      const mcqs = bank.filter((b) => b.skillId === skillId[target] && b.kind === 'MCQ').slice(0, 10)
      const correctCount = Math.min(10, Math.round(score / 10))
      mcqs.forEach((q, n) => {
        const right = n < correctCount
        items.push({
          order: n + 1,
          kind: 'MCQ',
          prompt: q.prompt,
          options: q.options as Prisma.InputJsonValue,
          correctIndex: q.correctIndex,
          bankItemId: q.id,
          response: String(right ? q.correctIndex : ((q.correctIndex ?? 0) + 1) % 4),
          itemScore: right ? 100 : 0,
          timeSpentSec: 40 + n * 7,
        })
      })
      const task = bank.find((b) => b.skillId === skillId[target] && b.kind === 'SHORT_TASK')!
      items.push({
        order: 11,
        kind: 'SHORT_TASK',
        prompt: task.prompt,
        bankItemId: task.id,
        timeSpentSec: 300,
        response:
          'I would first measure with the profiler to see which components re-render and why, then fix the biggest cause and measure again.',
        itemScore: score,
        feedback: 'Covered measurement and the main fix. Missing a second concrete change.',
      })
    } else {
      const segs = c.seed.transcript
      const qs = INTERVIEW_BANK[c.seed.family] ?? INTERVIEW_BANK.OTHER
      ;[
        qs[0],
        qs[1],
        `You mentioned ${c.seed.skills[0][0]}. What would you do differently if you did it again?`,
        qs[2],
        qs[3],
      ].forEach((q, n) => {
        items.push({
          order: n + 1,
          kind: n === 2 ? 'FOLLOW_UP' : 'VIDEO_QUESTION',
          prompt: q,
          response: segs[n % 3],
          transcript: segs[n % 3],
          timeSpentSec: 95,
        })
      })
      const lvl = (x: number) => Math.max(1, Math.min(5, x))
      const s5 = Math.round((score / 100) * 4 + 1)
      const sent = (n: number) => segs[n].split('. ')[1] ?? segs[n]
      rubric = {
        communication: { score: lvl(s5), evidence: sent(0) },
        depth: { score: lvl(s5), evidence: sent(1) },
        problemSolving: {
          score: lvl(s5 - (score < 80 ? 1 : 0)),
          evidence: segs[0].split('. ')[2] ?? sent(0),
        },
        roleFit: { score: lvl(s5), evidence: sent(2) },
      }
    }
    const integrity =
      k === 'cand-aisha'
        ? { tabSwitches: 4, pastes: 0, fullscreenExits: 0, flags: ['TAB_SWITCH_3_PLUS'] }
        : { tabSwitches: 0, pastes: 0, fullscreenExits: 0, flags: [] }
    const reviewed = k === 'cand-ananya' && !isExam
    await db.assessment.create({
      data: {
        candidateId: c.id,
        type,
        skillId: isExam ? skillId[target] : null,
        targetRoleTitle: isExam ? null : target,
        status,
        startedAt: new Date(taken.getTime() - 25 * 60_000),
        deadlineAt: new Date(taken.getTime() + 15 * 60_000),
        submittedAt: taken,
        scoredAt: taken,
        score,
        verdict: verdict(score),
        rubric,
        integrity,
        aiProvider: 'mock',
        published,
        humanReviewRequested: k === 'cand-lakshmi',
        humanReviewNote:
          k === 'cand-lakshmi' ? 'My answer to question 3 was cut off when my connection dropped.' : null,
        reviewedById: reviewed ? user['admin-divya'] : null,
        reviewNote: reviewed ? 'Checked the rubric evidence against the answers. Score confirmed.' : null,
        expiresAt: new Date(taken.getTime() + 365 * D),
        retakeAvailableAt: retake,
        items: { create: items },
      },
    })
  }

  // ---------- swipes ----------
  const sw = async (side: 'COMPANY' | 'CANDIDATE', ref: string, k: string, action: string, actor: string) =>
    db.swipe.create({
      data: { side, roleId: role[ref].id, candidateId: cand[k].id, actorUserId: user[actor], action },
    })
  await sw('COMPANY', 'MG-0101', 'cand-deepika', 'PASS', 'rec-kavya')
  await sw('COMPANY', 'MG-0102', 'cand-mohammed', 'SHORTLIST', 'rec-kavya')
  await sw('CANDIDATE', 'MG-0101', 'cand-harini', 'INTERESTED', 'cand-harini')
  await sw('CANDIDATE', 'MG-0104', 'cand-rohan', 'NOT_FOR_ME', 'cand-rohan')

  // ---------- matches and ledger ----------
  const curKey = monthKey(T)
  const grants = new Map<string, Set<string>>()
  const grant = async (co: string, key: string) => {
    const set = grants.get(co) ?? new Set<string>()
    if (set.has(key)) return
    set.add(key)
    grants.set(co, set)
    const at = key === curKey ? periodStart : new Date(`${key}-01T00:00:00Z`)
    await db.unlockLedger.create({
      data: {
        companyId: company[co].id,
        delta: plans[company[co].plan].unlocks,
        bucket: 'PLAN',
        reason: 'MONTHLY_GRANT',
        periodKey: key,
        createdAt: at,
      },
    })
  }
  for (const co of ['NS', 'KF', 'AN', 'HH']) await grant(co, curKey)

  const day = T.getUTCDate()
  const earlyMonth = day <= 8
  type M = {
    id: string
    ref: string
    cand: string
    source?: 'DECK' | 'SELECT'
    status: string
    stage: string
    requested: number
    accepted?: number
    replied?: number
    declined?: number
    closed?: number
    expiredReason?: string
    closedReason?: string
    declineReason?: string
    requester: string
    note?: string
    ledgerCurrent?: boolean
  }
  const MATCHES: M[] = [
    {
      id: 'M1',
      ref: 'MG-0101',
      cand: 'cand-ananya',
      status: 'ACTIVE',
      stage: 'INTERVIEW_SCHEDULED',
      requested: -6 * D,
      accepted: -5 * D,
      replied: -5 * D + 2 * H,
      requester: 'rec-kavya',
      note: 'Your checkout work is close to what we need on the merchant dashboard.',
    },
    {
      id: 'M2',
      ref: 'MG-0104',
      cand: 'cand-ananya',
      status: 'REQUESTED',
      stage: 'NEW',
      requested: -10 * H,
      requester: 'rec-sneha',
      note: 'We are a small team and you would own the whole loan application on the web.',
      ledgerCurrent: true,
    },
    {
      id: 'M3',
      ref: 'MG-0104',
      cand: 'cand-karthik',
      status: 'ACTIVE',
      stage: 'NEW',
      requested: -50 * H,
      accepted: -42 * H,
      requester: 'rec-sneha',
      ledgerCurrent: true,
    },
    {
      id: 'M4',
      ref: 'MG-0104',
      cand: 'cand-rohan',
      status: 'DECLINED',
      stage: 'NEW',
      requested: earlyMonth ? -1 * D - 3 * H : -4 * D,
      declined: earlyMonth ? -1 * D : -3 * D,
      declineReason: 'Not the right role: Looking for backend-only roles',
      requester: 'rec-sneha',
      ledgerCurrent: true,
    },
    {
      id: 'M5',
      ref: 'MG-0104',
      cand: 'cand-priya',
      status: 'DECLINED',
      stage: 'NEW',
      requested: earlyMonth ? -2 * D - 3 * H : -9 * D,
      declined: earlyMonth ? -2 * D : -8 * D,
      declineReason: 'Location',
      requester: 'rec-sneha',
      ledgerCurrent: true,
    },
    {
      id: 'M6',
      ref: 'MG-0106',
      cand: 'cand-mohammed',
      status: 'ACTIVE',
      stage: 'OFFER',
      requested: -16 * D,
      accepted: -15 * D,
      replied: -15 * D + 3 * H,
      requester: 'rec-omar',
    },
    {
      id: 'M7',
      ref: 'MG-0107',
      cand: 'cand-aisha',
      status: 'ACTIVE',
      stage: 'CHATTING',
      requested: -3 * D,
      accepted: -2 * D,
      replied: -2 * D + 4 * H,
      requester: 'rec-omar',
    },
    {
      id: 'M8',
      ref: 'MG-0108',
      cand: 'cand-imran',
      source: 'SELECT',
      status: 'ACTIVE',
      stage: 'INTERVIEW_SCHEDULED',
      requested: -1 * D - 20 * H,
      accepted: -1 * D - 20 * H,
      replied: -1 * D - 18 * H,
      requester: 'rec-omar',
    },
    {
      id: 'M9',
      ref: 'MG-0102',
      cand: 'cand-vikram',
      status: 'EXPIRED',
      stage: 'NEW',
      requested: -21 * D,
      accepted: -20 * D,
      expiredReason: 'COMPANY_NO_REPLY',
      requester: 'rec-kavya',
    },
    {
      id: 'M10',
      ref: 'MG-0103',
      cand: 'cand-priya',
      status: 'ACTIVE',
      stage: 'CHATTING',
      requested: -5 * D,
      accepted: -4 * D,
      replied: -4 * D + 1 * H,
      requester: 'rec-kavya',
    },
    {
      id: 'M11',
      ref: 'MG-0103',
      cand: 'cand-meera',
      status: 'CLOSED',
      stage: 'CLOSED',
      requested: -28 * D,
      accepted: -27 * D,
      replied: -27 * D + 2 * H,
      closed: -25 * D,
      closedReason: 'NOT_A_FIT',
      requester: 'rec-kavya',
    },
    {
      id: 'M12',
      ref: 'MG-0101',
      cand: 'cand-karthik',
      status: 'CLOSED',
      stage: 'CLOSED',
      requested: -34 * D,
      accepted: -33 * D,
      replied: -33 * D + 5 * H,
      closed: -30 * D,
      closedReason: 'CANDIDATE_WITHDREW',
      requester: 'rec-kavya',
    },
  ]
  const at = (ms: number | undefined) => (ms === undefined ? null : new Date(T.getTime() + ms))
  const matchId: Record<string, string> = {}
  const inr = Number(SETTING_DEFAULTS.inr_per_aed)
  for (const m of MATCHES) {
    const r = ROLES.find((x) => x.ref === m.ref)!
    const c = cand[m.cand].seed
    const fit = fitScore(
      {
        city: c.city,
        country: c.country,
        openToCountries: c.openTo,
        workModes: c.modes,
        noticePeriodDays: c.notice,
        expectedPayMinor:
          c.pay.currency === 'INR'
            ? payToMinor(c.pay.amount, 'INR', 'LPA')
            : payToMinor(c.pay.amount, 'AED', 'MONTH'),
        expectedPayCurrency: c.pay.currency,
        expectedPayPeriod: c.pay.period,
        skills: c.skills.map(([name, level, vb]) => ({ skillId: name, name, level, verifiedBy: vb })),
        scores: ASSESS.filter((a) => a[0] === m.cand && a[5] && a[3] === 'SCORED').map((a) => ({
          type: a[1],
          skillId: a[1] === 'EXAM' ? a[2] : null,
          score: a[4],
        })),
      },
      {
        city: r.city,
        country: r.country,
        workMode: r.mode,
        noticeMaxDays: r.notice,
        payCurrency: r.currency,
        payPeriod: r.period,
        payMaxMinor:
          r.currency === 'INR' ? payToMinor(r.pay[1], 'INR', 'LPA') : payToMinor(r.pay[1], 'AED', 'MONTH'),
        skills: [
          ...r.req.map(([n, l]) => ({ skillId: n, name: n, required: true, minLevel: l })),
          ...r.nice.map((n) => ({ skillId: n, name: n, required: false, minLevel: 1 })),
        ],
      },
      inr,
    ).total
    const requestedAt = at(m.requested)!
    const acceptedAt = at(m.accepted)
    const row = await db.match.create({
      data: {
        roleId: role[m.ref].id,
        companyId: company[r.company].id,
        candidateId: cand[m.cand].id,
        requestedById: user[m.requester],
        note: m.note ?? null,
        requestSnapshot: {
          title: r.title,
          payMinMinor:
            r.currency === 'INR' ? payToMinor(r.pay[0], 'INR', 'LPA') : payToMinor(r.pay[0], 'AED', 'MONTH'),
          payMaxMinor:
            r.currency === 'INR' ? payToMinor(r.pay[1], 'INR', 'LPA') : payToMinor(r.pay[1], 'AED', 'MONTH'),
          payCurrency: r.currency,
          payPeriod: r.period,
        },
        source: m.source ?? 'DECK',
        status: m.status,
        stage: m.stage,
        fitScore: fit,
        requestedAt,
        respondBy: new Date(requestedAt.getTime() + 48 * H),
        acceptedAt,
        declinedAt: at(m.declined),
        declineReason: m.declineReason ?? null,
        companyReplyBy: acceptedAt ? new Date(acceptedAt.getTime() + 48 * H) : null,
        companyFirstReplyAt: at(m.replied),
        closedAt: at(m.closed),
        closedReason: m.closedReason ?? null,
        expiredReason: m.expiredReason ?? null,
        createdAt: requestedAt,
      },
    })
    matchId[m.id] = row.id
    if (m.source !== 'SELECT') {
      await db.swipe.upsert({
        where: {
          side_roleId_candidateId: { side: 'COMPANY', roleId: role[m.ref].id, candidateId: cand[m.cand].id },
        },
        create: {
          side: 'COMPANY',
          roleId: role[m.ref].id,
          candidateId: cand[m.cand].id,
          actorUserId: user[m.requester],
          action: 'REQUEST',
          fitScore: fit,
        },
        update: { action: 'REQUEST' },
      })
      const key = m.ledgerCurrent ? curKey : monthKey(requestedAt)
      await grant(r.company, key)
      const led = await db.unlockLedger.create({
        data: {
          companyId: company[r.company].id,
          delta: -1,
          bucket: 'PLAN',
          reason: 'MATCH_REQUEST',
          periodKey: key,
          matchId: row.id,
          byUserId: user[m.requester],
          createdAt: requestedAt,
        },
      })
      await db.match.update({ where: { id: row.id }, data: { unlockLedgerId: led.id } })
    }
    if (acceptedAt) {
      await db.pipelineEvent.create({ data: { matchId: row.id, toStage: 'NEW', createdAt: acceptedAt } })
    }
  }

  // ---------- messages ----------
  const fmtIST = (d: Date) => {
    const l = new Date(d.getTime() + IST_OFFSET)
    const mon = l.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })
    return `${l.getUTCDate()} ${mon}, ${String(l.getUTCHours()).padStart(2, '0')}:${String(l.getUTCMinutes()).padStart(2, '0')} IST`
  }
  const fmtGST = (d: Date) => {
    const l = new Date(d.getTime() + GST_OFFSET)
    const mon = l.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })
    return `${l.getUTCDate()} ${mon}, ${String(l.getUTCHours()).padStart(2, '0')}:${String(l.getUTCMinutes()).padStart(2, '0')} GST`
  }
  const sys = async (mid: string, m: M, when: Date, body: string) =>
    db.message.create({
      data: { matchId: matchId[mid], kind: 'SYSTEM', body, createdAt: when, readAt: when },
    })
  const msg = async (
    mid: string,
    who: string,
    when: Date,
    body: string,
    kind = 'TEXT',
    meta?: Prisma.InputJsonValue,
  ) =>
    db.message.create({
      data: {
        matchId: matchId[mid],
        senderUserId: user[who],
        kind,
        body,
        meta,
        createdAt: when,
        readAt: when,
      },
    })
  const matchLine = (m: M, zone: 'IST' | 'GST') => {
    const a = at(m.accepted)!
    const f = zone === 'IST' ? fmtIST : fmtGST
    const r = ROLES.find((x) => x.ref === m.ref)!
    return `Match made on ${f(a)}. ${company[r.company].displayName} replies by ${f(new Date(a.getTime() + 48 * H))}.`
  }
  for (const m of MATCHES.filter((x) => x.accepted !== undefined)) {
    const zone = ROLES.find((x) => x.ref === m.ref)!.country === 'AE' ? 'GST' : 'IST'
    await sys(m.id, m, at(m.accepted)!, matchLine(m, zone))
  }
  const M1 = MATCHES[0]
  const m1a = at(M1.accepted)!.getTime()
  const slot1 = atLocal(T, 2, 10, 0, IST_OFFSET) // 15:30 IST = 10:00 UTC
  const ivM1 = await db.interview.create({
    data: {
      matchId: matchId.M1,
      proposedById: user['rec-arjun'],
      slots: [
        atLocal(T, 1, 11, 30, IST_OFFSET).toISOString(),
        atLocal(T, 2, 15, 30, IST_OFFSET).toISOString(),
        atLocal(T, 3, 11, 0, IST_OFFSET).toISOString(),
      ],
      chosenSlot: atLocal(T, 2, 15, 30, IST_OFFSET),
      durationMin: 45,
      mode: 'VIDEO',
      locationOrLink: 'https://meet.example/northbridge-ananya',
      timeZone: 'Asia/Kolkata',
      status: 'CONFIRMED',
      createdAt: new Date(m1a + 3 * H),
    },
  })
  void slot1
  await msg(
    'M1',
    'rec-arjun',
    new Date(m1a + 2 * H),
    'Hi Ananya, Arjun here, I run the web team at Northbridge. Your checkout rebuild is close to what we need on our merchant dashboard. Free for 30 minutes this week?',
  )
  await msg(
    'M1',
    'cand-ananya',
    new Date(m1a + 5 * H),
    'Hi Arjun, thanks. Thursday or Friday after 3 pm works.',
  )
  await msg(
    'M1',
    'rec-arjun',
    new Date(m1a + 6 * H),
    'Interview proposed: three times to pick from.',
    'INTERVIEW_PROPOSAL',
    { interviewId: ivM1.id },
  )
  await msg('M1', 'cand-ananya', new Date(m1a + 8 * H), 'Picked Friday 15:30. See you then.')
  const conf = atLocal(T, 2, 15, 30, IST_OFFSET)
  const confLocal = new Date(conf.getTime() + IST_OFFSET)
  const dow = confLocal.toLocaleString('en-GB', { weekday: 'short', timeZone: 'UTC' })
  const mon = confLocal.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })
  await db.message.create({
    data: {
      matchId: matchId.M1,
      kind: 'INTERVIEW_CONFIRMED',
      body: `Interview confirmed: ${dow} ${confLocal.getUTCDate()} ${mon}, 15:30 IST, 45 min, video call. Link: https://meet.example/northbridge-ananya`,
      meta: { interviewId: ivM1.id },
      createdAt: new Date(m1a + 8 * H + 60_000),
      readAt: new Date(m1a + 8 * H + 60_000),
    },
  })
  await db.pipelineEvent.createMany({
    data: [
      { matchId: matchId.M1, fromStage: 'NEW', toStage: 'CHATTING', createdAt: new Date(m1a + 2 * H) },
      {
        matchId: matchId.M1,
        fromStage: 'CHATTING',
        toStage: 'INTERVIEW_SCHEDULED',
        createdAt: new Date(m1a + 8 * H),
      },
    ],
  })

  const M6 = MATCHES[5]
  const m6a = at(M6.accepted)!.getTime()
  const m6 = [
    [
      'rec-omar',
      'Hello Mohammed, Omar from Al Noor. We run 30 services on Kubernetes and release weekly. Your pitch is exactly the change we need. Can we talk this week?',
    ],
    ['cand-mohammed', 'Hi Omar, happy to. I am free Tuesday or Wednesday evening.'],
    ['rec-omar', 'Tuesday at 18:00 works. I will send a calendar invite with the address in Jebel Ali.'],
    ['cand-mohammed', 'Confirmed. Thank you.'],
    [
      'rec-omar',
      'Thanks for coming in yesterday. The team liked your walkthrough of the release pipeline. We would like a second conversation with our CTO.',
    ],
    ['cand-mohammed', 'Great, any day next week works.'],
    [
      'rec-omar',
      "We've sent the offer letter to your email. AED 23,500 a month plus housing allowance. Can you confirm your notice period with your current employer?",
    ],
  ]
  for (const [n, [who, body]] of m6.entries()) await msg('M6', who, new Date(m6a + (3 + n * 30) * H), body)
  await db.message.create({
    data: {
      matchId: matchId.M6,
      kind: 'SYSTEM',
      body: 'Al Noor Logistics moved you to Offer for DevOps Engineer. Expect details from Omar Al Mansoori here or by email.',
      createdAt: new Date(m6a + (3 + 6 * 30) * H - 60_000),
    },
  })
  await db.pipelineEvent.createMany({
    data: [
      { matchId: matchId.M6, fromStage: 'NEW', toStage: 'CHATTING', createdAt: new Date(m6a + 3 * H) },
      {
        matchId: matchId.M6,
        fromStage: 'CHATTING',
        toStage: 'INTERVIEW_SCHEDULED',
        createdAt: new Date(m6a + 63 * H),
      },
      {
        matchId: matchId.M6,
        fromStage: 'INTERVIEW_SCHEDULED',
        toStage: 'INTERVIEWED',
        createdAt: new Date(m6a + 120 * H),
      },
      { matchId: matchId.M6, fromStage: 'INTERVIEWED', toStage: 'OFFER', createdAt: new Date(m6a + 182 * H) },
    ],
  })

  const M7 = MATCHES[6]
  const m7a = at(M7.accepted)!.getTime()
  await msg(
    'M7',
    'rec-omar',
    new Date(m7a + 4 * H),
    'Hi Aisha, Omar from Al Noor. You would be our first automation engineer. What does your current CI setup look like?',
  )
  await msg(
    'M7',
    'cand-aisha',
    new Date(m7a + 9 * H),
    'Hi Omar. Playwright runs on every pull request in GitHub Actions, about 22 minutes for the full suite.',
  )
  await db.pipelineEvent.create({
    data: { matchId: matchId.M7, fromStage: 'NEW', toStage: 'CHATTING', createdAt: new Date(m7a + 4 * H) },
  })

  const M10 = MATCHES[9]
  const m10a = at(M10.accepted)!.getTime()
  await msg(
    'M10',
    'rec-kavya',
    new Date(m10a + 1 * H),
    'Hi Priya, Kavya from Northbridge. Our risk team needs someone who can own the weekly merchant reports. Your forecasting work stood out.',
  )
  await msg(
    'M10',
    'cand-priya',
    new Date(m10a + 3 * H),
    'Thank you Kavya. I would like to know more about the data you work with.',
  )
  await msg(
    'M10',
    'rec-kavya',
    new Date(m10a + 5 * H),
    'Payments and payouts for 12,000 merchants, about 40 million rows a month. I will set up a call with the risk lead.',
  )
  await db.pipelineEvent.create({
    data: { matchId: matchId.M10, fromStage: 'NEW', toStage: 'CHATTING', createdAt: new Date(m10a + 1 * H) },
  })

  for (const mid of ['M11', 'M12']) {
    const m = MATCHES.find((x) => x.id === mid)!
    await msg(
      mid,
      'rec-kavya',
      at(m.replied)!,
      'Thanks for accepting. Could we set up a first call this week?',
    )
  }
  await db.message.create({
    data: {
      matchId: matchId.M11,
      kind: 'SYSTEM',
      body: 'Northbridge Systems closed this conversation: Not a fit for Data Analyst. Your profile stays live for other companies.',
      createdAt: at(MATCHES[10].closed)!,
    },
  })
  await db.message.create({
    data: {
      matchId: matchId.M12,
      kind: 'SYSTEM',
      body: 'Karthik withdrew from this role.',
      createdAt: at(MATCHES[11].closed)!,
    },
  })
  await db.message.create({
    data: {
      matchId: matchId.M9,
      kind: 'SYSTEM',
      body: "This match expired because Northbridge Systems didn't reply within 48 hours.",
      createdAt: new Date(at(MATCHES[8].accepted)!.getTime() + 48 * H),
    },
  })

  // M8 (Select) chat and onsite interview at T+1 d 10:00 GST.
  const M8 = MATCHES[7]
  const m8a = at(M8.accepted)!.getTime()
  const ivM8 = await db.interview.create({
    data: {
      matchId: matchId.M8,
      proposedById: user['admin-yusuf'],
      slots: [atLocal(T, 1, 10, 0, GST_OFFSET).toISOString()],
      chosenSlot: atLocal(T, 1, 10, 0, GST_OFFSET),
      durationMin: 60,
      mode: 'ONSITE',
      locationOrLink: 'Al Noor Logistics, Jebel Ali Free Zone, Gate 4',
      timeZone: 'Asia/Dubai',
      status: 'CONFIRMED',
      createdAt: new Date(m8a + 2 * H),
    },
  })
  await msg(
    'M8',
    'admin-yusuf',
    new Date(m8a + 2 * H),
    'Hello Imran, Yusuf from the MIYO desk. Al Noor would like to meet you at Jebel Ali tomorrow at 10:00.',
    'INTERVIEW_PROPOSAL',
    { interviewId: ivM8.id },
  )
  await db.message.create({
    data: {
      matchId: matchId.M8,
      kind: 'INTERVIEW_CONFIRMED',
      body: `Interview confirmed: ${fmtGST(atLocal(T, 1, 10, 0, GST_OFFSET)).replace(', ', ' ')}, 60 min, onsite. Address: Al Noor Logistics, Jebel Ali Free Zone, Gate 4`,
      meta: { interviewId: ivM8.id },
      createdAt: new Date(m8a + 3 * H),
    },
  })
  await db.pipelineEvent.createMany({
    data: [
      { matchId: matchId.M8, fromStage: 'NEW', toStage: 'CHATTING', createdAt: new Date(m8a + 2 * H) },
      {
        matchId: matchId.M8,
        fromStage: 'CHATTING',
        toStage: 'INTERVIEW_SCHEDULED',
        createdAt: new Date(m8a + 3 * H),
      },
    ],
  })

  // ---------- payments and invoices ----------
  const seq: Record<'INR' | 'AED', number> = { INR: 0, AED: 0 }
  const pay = async (
    co: string,
    purpose: string,
    amount: number,
    method: string,
    handle: string,
    when: Date,
    status = 'SUCCEEDED',
    desc: string,
    failureReason?: string,
  ) => {
    const c = company[co]
    const tax = taxFor(c.currency, c.taxId, amount)
    const p = await db.payment.create({
      data: {
        companyId: c.id,
        purpose,
        amountMinor: amount,
        taxMinor: tax.total,
        totalMinor: amount + tax.total,
        currency: c.currency,
        method,
        methodLast4OrHandle: handle,
        status,
        failureReason: failureReason ?? null,
        providerRef: `seed_${purpose.toLowerCase()}_${when.getTime().toString(36)}`,
        paidAt: status === 'SUCCEEDED' ? when : null,
        fulfilledAt: status === 'SUCCEEDED' ? when : null,
        createdAt: when,
      },
    })
    if (status === 'SUCCEEDED') {
      seq[c.currency] += 1
      await db.invoice.create({
        data: {
          paymentId: p.id,
          number: invoiceNumber(c.currency, when.getUTCFullYear(), seq[c.currency]),
          taxType: tax.type,
          taxRateBp: tax.rateBp,
          billedTo: { name: c.legal, address: c.address, taxId: c.taxId },
          issuedAt: when,
          lines: [
            { description: desc, amountMinor: amount },
            ...tax.lines.map((l) => ({ description: l.label, amountMinor: l.amountMinor, tax: true })),
          ],
        },
      })
    }
    return p
  }
  const monthLabel = (d: Date) =>
    d.toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  for (const d of [
    new Date(T.getTime() - 60 * D),
    new Date(T.getTime() - 30 * D),
    new Date(periodStart.getTime() + 6 * H),
  ]) {
    await pay('NS', 'SUBSCRIPTION', 1250000, 'CARD', '4242', d, 'SUCCEEDED', `Growth plan, ${monthLabel(d)}`)
  }
  const s2pay = await pay(
    'NS',
    'SELECT_FEE',
    2500000,
    'UPI',
    'success@miyo',
    new Date(T.getTime() - 3 * D),
    'SUCCEEDED',
    'MIYO Select shortlist: Cloud Architect (MG-0102)',
  )
  for (const d of [new Date(T.getTime() - 30 * D), new Date(periodStart.getTime() + 6 * H)]) {
    await pay('AN', 'SUBSCRIPTION', 184900, 'CARD', '4242', d, 'SUCCEEDED', `Team plan, ${monthLabel(d)}`)
  }
  const s1pay = await pay(
    'AN',
    'SELECT_FEE',
    109900,
    'BANK_TRANSFER',
    'MIYO-PAY-4QX8N',
    new Date(T.getTime() - 9 * D),
    'SUCCEEDED',
    'MIYO Select shortlist: Logistics Operations Supervisor (MG-0108)',
  )
  await pay(
    'KF',
    'SUBSCRIPTION',
    1250000,
    'CARD',
    '0002',
    new Date(T.getTime() - 1 * D),
    'FAILED',
    'Growth plan',
    'Card declined by bank',
  )
  await db.setting.update({ where: { key: 'invoice_seq_in' }, data: { value: String(seq.INR) } })
  await db.setting.update({ where: { key: 'invoice_seq_ae' }, data: { value: String(seq.AED) } })
  await db.auditLog.create({
    data: {
      actorUserId: user['admin-yusuf'],
      action: 'payment.mark_paid',
      targetType: 'PAYMENT',
      targetId: s1pay.id,
      before: { status: 'PENDING' },
      after: { status: 'SUCCEEDED' },
      createdAt: new Date(T.getTime() - 9 * D),
    },
  })

  // ---------- MIYO Select ----------
  const s1 = await db.selectRequest.create({
    data: {
      companyId: company.AN.id,
      roleId: role['MG-0108'].id,
      requestedById: user['rec-omar'],
      status: 'SHORTLIST_READY',
      brief: {
        mustHaves: ['5+ years in warehouse operations', 'Has supervised large shifts', 'Strong on safety'],
        dealBreakers: 'No night-shift experience',
        idealBackground: 'Supervisor from a 3PL or FMCG warehouse in Jebel Ali or Sharjah.',
        interviewAvailability: ['Mon 10:00', 'Tue 10:00', 'Wed 15:00'],
        hiringManagerNotes: 'Night shift starts at 22:00. Transport is provided.',
      },
      assignedAdminId: user['admin-yusuf'],
      dueAt: new Date(T.getTime() - 1 * D),
      feeMinor: 109900,
      feeCurrency: 'AED',
      paymentId: s1pay.id,
      shortlistSharedAt: new Date(T.getTime() - 2 * D),
      stats: { scored: 140, contacted: 18, interested: 9, screened: 6 },
      createdAt: new Date(T.getTime() - 9 * D),
    },
  })
  const S1E: [string, number, number, string, string[], string[], string][] = [
    [
      'cand-imran',
      1,
      92,
      'Runs a 120-person night shift at Jebel Ali with 99.2% pick accuracy; knows the site and the SAP setup.',
      ['Large-shift leadership', 'Pick accuracy above 99%', 'Lives 25 minutes from Jebel Ali'],
      ['SAP EWM is level 3; check comfort with configuration', 'Wants a path to site manager'],
      'INTERVIEW',
    ],
    [
      'cand-faisal',
      2,
      85,
      'Schedules 85 trucks a day across two emirates; knows SAP EWM and has a valid UAE licence.',
      ['Route planning', 'SAP EWM certified', 'Can start in 15 days'],
      ['Has not managed more than 20 people', 'Pay ask is near the top of the band'],
      'PENDING',
    ],
    [
      'cand-joseph',
      3,
      81,
      'Cut loading-bay turnaround from 50 to 32 minutes at an FMCG warehouse in Dubai.',
      ['Loading-bay planning', 'Safety checks every shift', 'Pay ask is low in the band'],
      ['Day shift so far; confirm night-shift readiness', 'No SAP experience yet'],
      'PENDING',
    ],
    [
      'cand-ravi',
      4,
      74,
      'Nine years supervising bonded warehouses in Kerala with clean customs audits; ready to relocate.',
      ['Audit discipline', 'Team of 40', 'Wants to move to the UAE'],
      ['Needs a visa and relocation', 'Notice period is 60 days'],
      'PENDING',
    ],
  ]
  for (const [k, rank, score, why, strengths, worth, decision] of S1E) {
    await db.selectCandidate.create({
      data: {
        requestId: s1.id,
        candidateId: cand[k].id,
        rank,
        score,
        whyPicked: why,
        strengths,
        worthAsking: worth,
        candidateConfirmedAt: new Date(T.getTime() - 3 * D),
        decision,
        decidedAt: decision === 'INTERVIEW' ? at(M8.accepted) : null,
        matchId: decision === 'INTERVIEW' ? matchId.M8 : null,
      },
    })
  }
  await db.selectRequest.create({
    data: {
      companyId: company.NS.id,
      roleId: role['MG-0102'].id,
      requestedById: user['rec-kavya'],
      status: 'IN_PROGRESS',
      brief: {
        mustHaves: [
          '8+ years in infrastructure, 4+ on AWS',
          'Terraform for everything',
          'Has led a cost reduction',
        ],
        dealBreakers: 'Notice above 60 days',
        idealBackground: 'Platform lead from a payments or streaming company in Hyderabad.',
        interviewAvailability: ['Tue 11:00', 'Thu 15:00'],
        hiringManagerNotes: 'Arjun Mehta runs the interviews. Two rounds, both video.',
      },
      assignedAdminId: user['admin-divya'],
      dueAt: new Date(T.getTime() + 4 * D),
      feeMinor: 2500000,
      feeCurrency: 'INR',
      paymentId: s2pay.id,
      stats: { scored: 64, contacted: 7, interested: 3, screened: 1 },
      createdAt: new Date(T.getTime() - 3 * D),
    },
  })

  // ---------- notifications ----------
  const note = (
    k: string,
    kind: string,
    title: string,
    body: string,
    href: string,
    read: boolean,
    ago: number,
  ) =>
    db.notification.create({
      data: {
        userId: user[k],
        kind,
        title,
        body,
        href,
        readAt: read ? new Date(T.getTime() - ago) : null,
        createdAt: new Date(T.getTime() - ago),
      },
    })
  await note(
    'cand-ananya',
    'MATCH_REQUESTED',
    'Kesari Fintech wants to talk',
    `Kesari Fintech wants to talk about Full-stack Engineer (React + Go), ₹18–28 LPA, Bengaluru (hybrid). Accept by ${fmtIST(new Date(at(MATCHES[1].requested)!.getTime() + 48 * H))} to share your name and contact.`,
    `/c/matches/${matchId.M2}`,
    false,
    10 * H,
  )
  await note(
    'cand-ananya',
    'INTERVIEW_REMINDER',
    'Interview with Northbridge Systems',
    `${dow} ${confLocal.getUTCDate()} ${mon}, 15:30 IST, 45 min, video call.`,
    `/c/matches/${matchId.M1}`,
    false,
    2 * H,
  )
  await note(
    'rec-kavya',
    'SELECT_ACCEPTED',
    'MIYO desk accepted your Select request',
    'Divya Menon is running the Cloud Architect shortlist. Shortlist due in 4 days.',
    '/r/select',
    false,
    2 * D,
  )
  await note(
    'rec-sneha',
    'MATCH_ACCEPTED',
    'Karthik accepted',
    'Karthik accepted. Send your first message within 6 hours.',
    `/r/matches/${matchId.M3}`,
    false,
    42 * H,
  )
  await note(
    'rec-omar',
    'SELECT_SHORTLIST_READY',
    'Shortlist ready',
    'Your MIYO Select shortlist for Logistics Operations Supervisor is ready: 4 candidates.',
    `/r/select/${s1.id}`,
    true,
    2 * D,
  )

  // ---------- report ----------
  await db.report.create({
    data: {
      reporterUserId: user['cand-joseph'],
      targetType: 'COMPANY',
      targetId: company.AN.id,
      reason: 'OTHER',
      details: 'Asked for my passport copy before any interview.',
      createdAt: new Date(T.getTime() - 1 * D),
    },
  })

  // ---------- reliability ----------
  for (const co of ['NS', 'KF', 'AN', 'HH']) {
    const accepted = await db.match.findMany({
      where: { companyId: company[co].id, acceptedAt: { gte: new Date(T.getTime() - 90 * D) } },
    })
    await db.company.update({
      where: { id: company[co].id },
      data: { reliabilityScore: reliabilityFrom(accepted) },
    })
  }

  // ---------- synthetic analytics, 60 days ----------
  const rows: Prisma.EventCreateManyInput[] = []
  const daily: [string, number, Record<string, unknown>][] = [
    ['auth_login', 40, { method: 'quick' }],
    ['deck_card_viewed', 180, {}],
    ['deck_swipe', 60, { action: 'SHORTLIST' }],
    ['match_requested', 6, { instant: false }],
    ['match_accepted', 4, {}],
    ['pitch_submitted', 2, {}],
    ['assessment_completed', 3, { type: 'EXAM' }],
    ['interview_confirmed', 2, {}],
    ['hire_recorded', 0.3, { source: 'DECK' }],
    ['verification_submitted', 0.6, {}],
  ]
  for (let dd = 60; dd >= 1; dd--) {
    const dayStart = new Date(T.getTime() - dd * D)
    const weekend = [0, 6].includes(dayStart.getUTCDay())
    for (const [name, mean, props] of daily) {
      const target = mean * (weekend ? 0.45 : 1.15) * (0.8 + rnd() * 0.4)
      const n = Math.floor(target) + (rnd() < target - Math.floor(target) ? 1 : 0)
      for (let i = 0; i < n; i++) {
        const extra: Record<string, unknown> =
          name === 'deck_swipe'
            ? { action: rnd() < 0.55 ? 'PASS' : 'SHORTLIST' }
            : name === 'verification_submitted'
              ? { autoPassed: rnd() < 0.7, hoursInQueue: Math.round(rnd() * 20) }
              : {}
        rows.push({
          name,
          props: { ...props, ...extra, synthetic: true },
          createdAt: new Date(dayStart.getTime() + Math.floor(rnd() * D)),
        })
      }
    }
  }
  for (let i = 0; i < rows.length; i += 2000) await db.event.createMany({ data: rows.slice(i, i + 2000) })

  void DEV_ATS_KEY
  log(
    `Seeded at ${T.toISOString()}: ${CANDIDATES.length + 1} candidates, ${COMPANIES.length} companies, ${ROLES.length} roles, ${MATCHES.length} matches, ${rows.length} synthetic events. Media: ${hasMedia ? 'yes' : 'placeholders'}.`,
  )
  return { T, matchId, user, company: Object.fromEntries(Object.entries(company).map(([k, v]) => [k, v.id])) }
}
