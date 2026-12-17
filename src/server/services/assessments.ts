import { currentWorkspace } from '../workspace'
import { db, json } from '../db'
import { now, addHours, addMinutes } from '../clock'
import { track } from '../events'
import { audit } from '../audit'
import { ai, interviewScore, verdictFor, type InterviewRubric } from '../adapters/ai'
import { hash } from '../adapters/select'
import { notifier, notifyMany } from '../adapters/notifications'
import { storage } from '../adapters/storage'
import { adminUserIds } from './company'
import { refreshStrength } from './candidate'
import { fail } from '@/lib/errors'
import { formatDate } from '@/lib/dates'

export const EXAM_MINUTES = 20
export const INTERVIEW_MINUTES = 40
const GRACE_MS = 30_000
type Integrity = { tabSwitches: number; pastes: number; fullscreenExits: number; flags: string[] }

const VERDICT_WORD: Record<string, string> = {
  STRONG: 'Strong',
  SOLID: 'Solid',
  MIXED: 'Mixed',
  NEEDS_WORK: 'Needs work',
}

function seeded<T>(xs: T[], seed: string) {
  return [...xs]
    .map((x, i) => ({ x, k: hash(`${seed}:${i}`) }))
    .sort((a, b) => a.k - b.k)
    .map((v) => v.x)
}

export async function sweep(candidateId: string) {
  const t = await now()
  const stale = await db.assessment.findMany({
    where: { candidateId, status: 'IN_PROGRESS', deadlineAt: { lt: new Date(t.getTime() - GRACE_MS) } },
    include: { items: true },
  })
  for (const a of stale) {
    const answered = a.items.some((i) => i.response || i.responseVideoKey)
    if (answered || t.getTime() <= a.deadlineAt!.getTime() + 10 * 60_000)
      await score(
        a.id,
        json<Integrity>(a.integrity, { tabSwitches: 0, pastes: 0, fullscreenExits: 0, flags: [] }),
      )
    else
      await db.assessment.update({
        where: { id: a.id },
        data: { status: 'ABANDONED', retakeAvailableAt: addHours(t, (a.type === 'EXAM' ? 30 : 14) * 24) },
      })
  }
  await db.assessment.updateMany({
    where: { candidateId, status: 'SCORED', expiresAt: { lt: t } },
    data: { status: 'EXPIRED', published: false },
  })
}

export async function overview(candidateId: string) {
  await sweep(candidateId)
  const t = await now()
  const p = await db.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    include: { skills: { include: { skill: true } } },
  })
  const all = await db.assessment.findMany({
    where: { candidateId },
    include: { skill: true },
    orderBy: { createdAt: 'desc' },
  })
  const bankCounts = await db.questionBankItem.groupBy({
    by: ['skillId'],
    where: { kind: 'MCQ' },
    _count: true,
  })
  const enough = new Set(bankCounts.filter((b) => b._count >= 10).map((b) => b.skillId))
  const state = (last: (typeof all)[number] | undefined) => {
    if (!last) return { label: 'Not taken', tone: 'neutral' as const, action: 'start' as const }
    if (last.status === 'IN_PROGRESS')
      return { label: 'In progress', tone: 'info' as const, action: 'resume' as const }
    if (['FLAGGED', 'HUMAN_REVIEW', 'SUBMITTED'].includes(last.status))
      return { label: 'Pending review', tone: 'warning' as const, action: 'view' as const, score: last.score }
    if (last.status === 'EXPIRED')
      return {
        label: 'Expired. Retake to show it again.',
        tone: 'neutral' as const,
        action: 'start' as const,
        score: last.score,
      }
    const locked = last.retakeAvailableAt && last.retakeAvailableAt > t
    if (last.status === 'ABANDONED')
      return locked
        ? {
            label: `Abandoned · Retake from ${formatDate(last.retakeAvailableAt!)}`,
            tone: 'neutral' as const,
            action: 'locked' as const,
            until: formatDate(last.retakeAvailableAt!),
          }
        : { label: 'Not taken', tone: 'neutral' as const, action: 'start' as const }
    const pass = last.type === 'INTERVIEW' || (last.score ?? 0) >= 70
    if (pass)
      return {
        label:
          last.type === 'EXAM'
            ? `Score ${last.score} · Verified`
            : `Score ${last.score} · ${VERDICT_WORD[last.verdict ?? ''] ?? ''}`,
        tone: 'success' as const,
        action: 'view' as const,
        score: last.score,
      }
    return locked
      ? {
          label: `Score ${last.score} · Retake from ${formatDate(last.retakeAvailableAt!)}`,
          tone: 'neutral' as const,
          action: 'locked' as const,
          score: last.score,
          until: formatDate(last.retakeAvailableAt!),
        }
      : {
          label: `Score ${last.score}`,
          tone: 'neutral' as const,
          action: 'start' as const,
          score: last.score,
        }
  }
  const exams = p.skills
    .filter((s) => s.skill.hasExam)
    .map((s) => {
      const last = all.find((a) => a.type === 'EXAM' && a.skillId === s.skillId)
      return {
        skillId: s.skillId,
        name: s.skill.name,
        available: enough.has(s.skillId),
        lastId: last?.id ?? null,
        ...state(last),
      }
    })
  const lastInterview = all.find((a) => a.type === 'INTERVIEW' && a.targetRoleTitle === p.currentTitle)
  return {
    exams,
    interview: { title: p.currentTitle, lastId: lastInterview?.id ?? null, ...state(lastInterview) },
    inProgress: all.find((a) => a.status === 'IN_PROGRESS')?.id ?? null,
    others: all.filter(
      (a) => a.type === 'INTERVIEW' && a.targetRoleTitle !== p.currentTitle && a.score !== null,
    ),
  }
}

export async function startAssessment(
  userId: string,
  candidateId: string,
  input: { type: 'EXAM' | 'INTERVIEW'; skillId?: string; consent: boolean; testLimitSec?: number },
) {
  if (!input.consent) fail('CONSENT_REQUIRED', 'Tick the box to confirm you understand how this is scored.')
  // Scoring here is a sample scorer. A real person's result would be invented, so verified profiles wait
  // until a reviewed scorer is connected.
  if ((await currentWorkspace()) === 'LIVE')
    fail(
      'NOT_IN_PILOT',
      'Skill checks are not part of the pilot yet. Your profile and pitch are what companies see.',
    )
  await sweep(candidateId)
  const p = await db.candidateProfile.findUniqueOrThrow({ where: { id: candidateId } })
  const open = await db.assessment.findFirst({ where: { candidateId, status: 'IN_PROGRESS' } })
  if (open)
    fail('ASSESSMENT_IN_PROGRESS', 'Finish the assessment you already started first.', {
      assessmentId: open.id,
    })
  const t = await now()
  const last = await db.assessment.findFirst({
    where: {
      candidateId,
      type: input.type,
      ...(input.type === 'EXAM' ? { skillId: input.skillId } : { targetRoleTitle: p.currentTitle }),
    },
    orderBy: { createdAt: 'desc' },
  })
  if (last?.retakeAvailableAt && last.retakeAvailableAt > t) {
    const skill = input.skillId ? await db.skill.findUnique({ where: { id: input.skillId } }) : null
    fail(
      'RETAKE_LOCKED',
      input.type === 'EXAM'
        ? `You can retake the ${skill?.name ?? ''} exam from ${formatDate(last.retakeAvailableAt)}.`
        : `You can retake the AI interview from ${formatDate(last.retakeAvailableAt)}.`,
      { availableAt: last.retakeAvailableAt.toISOString() },
    )
  }
  const limitMin = input.type === 'EXAM' ? EXAM_MINUTES : INTERVIEW_MINUTES
  const testLimit =
    process.env.DEMO_TOOLS_ENABLED === 'true' && input.testLimitSec ? input.testLimitSec : null
  const deadlineAt = testLimit ? new Date(t.getTime() + testLimit * 1000) : addMinutes(t, limitMin)
  if (input.type === 'EXAM') {
    if (!input.skillId) fail('VALIDATION', 'Pick a skill.')
    const owns = await db.candidateSkill.findFirst({ where: { candidateId, skillId: input.skillId } })
    if (!owns) fail('VALIDATION', 'Add this skill to your profile first.')
    const bank = await db.questionBankItem.findMany({ where: { skillId: input.skillId } })
    const mcq = bank.filter((b) => b.kind === 'MCQ')
    if (mcq.length < 10) fail('EXAM_UNAVAILABLE', 'Exam coming soon.')
    const a = await db.assessment.create({
      data: {
        candidateId,
        type: 'EXAM',
        skillId: input.skillId,
        status: 'IN_PROGRESS',
        startedAt: t,
        deadlineAt,
        aiProvider: ai.name,
      },
    })
    const pick = (d: number, n: number) =>
      seeded(
        mcq.filter((q) => q.difficulty === d),
        `${a.id}:${d}`,
      ).slice(0, n)
    const chosen = seeded([...pick(1, 3), ...pick(2, 4), ...pick(3, 3)], a.id)
    const task = seeded(
      bank.filter((b) => b.kind === 'SHORT_TASK'),
      a.id,
    )[0]
    await db.assessmentItem.createMany({
      data: [
        ...chosen.map((q, i) => ({
          assessmentId: a.id,
          order: i + 1,
          kind: 'MCQ',
          prompt: q.prompt,
          options: q.options as object,
          correctIndex: q.correctIndex,
          bankItemId: q.id,
        })),
        ...(task
          ? [
              {
                assessmentId: a.id,
                order: chosen.length + 1,
                kind: 'SHORT_TASK',
                prompt: task.prompt,
                bankItemId: task.id,
              },
            ]
          : []),
      ],
    })
    await track('assessment_started', { type: 'EXAM', skill: input.skillId }, { userId, role: 'CANDIDATE' })
    return a
  }
  const bank = (
    await db.questionBankItem.findMany({ where: { roleFamily: p.roleFamily, kind: 'VIDEO_QUESTION' } })
  ).map((q) => q.prompt)
  const fallback =
    bank.length >= 4
      ? bank
      : (await db.questionBankItem.findMany({ where: { roleFamily: 'OTHER', kind: 'VIDEO_QUESTION' } })).map(
          (q) => q.prompt,
        )
  const skills = (await db.candidateSkill.findMany({ where: { candidateId }, include: { skill: true } })).map(
    (s) => s.skill.name,
  )
  const qs = await ai.generateInterviewQuestions({
    roleFamily: p.roleFamily,
    title: p.currentTitle,
    skills,
    bank: fallback,
  })
  const a = await db.assessment.create({
    data: {
      candidateId,
      type: 'INTERVIEW',
      targetRoleTitle: p.currentTitle,
      status: 'IN_PROGRESS',
      startedAt: t,
      deadlineAt,
      aiProvider: ai.name,
    },
  })
  await db.assessmentItem.createMany({
    data: qs.map((q, i) => ({ assessmentId: a.id, order: i + 1, kind: 'VIDEO_QUESTION', prompt: q })),
  })
  await track('assessment_started', { type: 'INTERVIEW' }, { userId, role: 'CANDIDATE' })
  return a
}

export async function ownAssessment(candidateId: string, id: string) {
  const a = await db.assessment.findFirst({
    where: { id, candidateId },
    include: { skill: true, items: { orderBy: { order: 'asc' } } },
  })
  if (!a) return fail('NOT_FOUND', 'Assessment not found.')
  return a
}

export function publicItems(
  items: {
    id: string
    order: number
    kind: string
    prompt: string
    options: unknown
    response: string | null
    responseVideoKey: string | null
    timeSpentSec: number | null
  }[],
) {
  return items.map((i) => ({
    id: i.id,
    order: i.order,
    kind: i.kind,
    prompt: i.prompt,
    options: json<string[] | null>(i.options, null),
    response: i.response,
    hasVideo: !!i.responseVideoKey,
    videoUrl: i.responseVideoKey ? storage.getSignedUrl(i.responseVideoKey) : null,
    timeSpentSec: i.timeSpentSec,
  }))
}

export async function saveAnswer(
  candidateId: string,
  id: string,
  itemId: string,
  input: { response?: string | null; videoKey?: string | null; timeSpentSec?: number },
) {
  const a = await ownAssessment(candidateId, id)
  const t = await now()
  if (a.status !== 'IN_PROGRESS') fail('DEADLINE_PASSED', 'This assessment is already submitted.')
  if (a.deadlineAt && t.getTime() > a.deadlineAt.getTime() + GRACE_MS) {
    await score(
      a.id,
      json<Integrity>(a.integrity, { tabSwitches: 0, pastes: 0, fullscreenExits: 0, flags: [] }),
    )
    fail('DEADLINE_PASSED', "Time's up. We submitted your answers.")
  }
  const item = a.items.find((i) => i.id === itemId)
  if (!item) return fail('NOT_FOUND', 'Question not found.')
  if (item.kind === 'SHORT_TASK' && (input.response ?? '').length > 1500)
    fail('TOO_LONG', 'Answers can be up to 1,500 characters.')
  await db.assessmentItem.update({
    where: { id: itemId },
    data: {
      response: input.response ?? item.response,
      responseVideoKey: input.videoKey ?? item.responseVideoKey,
      timeSpentSec: (item.timeSpentSec ?? 0) + Math.max(0, Math.min(3600, input.timeSpentSec ?? 0)),
    },
  })
  if (input.response !== undefined && !input.videoKey && a.type === 'INTERVIEW')
    await db.assessment.update({ where: { id }, data: { answeredInText: true } })
  if (a.type === 'INTERVIEW' && item.order === 2 && !a.items.some((i) => i.kind === 'FOLLOW_UP')) {
    const transcript = await ai.transcribe(input.videoKey ?? null, input.response ?? null)
    const follow = await ai.generateFollowUp(item.prompt, transcript)
    await db.$transaction([
      ...a.items
        .filter((i) => i.order >= 3)
        .map((i) => db.assessmentItem.update({ where: { id: i.id }, data: { order: i.order + 1 } })),
      db.assessmentItem.create({ data: { assessmentId: a.id, order: 3, kind: 'FOLLOW_UP', prompt: follow } }),
    ])
  }
  await track('assessment_item_answered', {
    type: a.type,
    order: item.order,
    timeSpentSec: input.timeSpentSec ?? 0,
  })
  return { savedAt: t.toISOString() }
}

export async function recordIntegrity(
  candidateId: string,
  id: string,
  input: { tabSwitches: number; pastes: number; fullscreenExits: number },
) {
  const a = await ownAssessment(candidateId, id)
  if (a.status !== 'IN_PROGRESS') return { ok: true }
  const cur = json<Integrity>(a.integrity, { tabSwitches: 0, pastes: 0, fullscreenExits: 0, flags: [] })
  const next = {
    ...cur,
    tabSwitches: Math.max(cur.tabSwitches, input.tabSwitches),
    pastes: Math.max(cur.pastes, input.pastes),
    fullscreenExits: Math.max(cur.fullscreenExits, input.fullscreenExits),
  }
  await db.assessment.update({ where: { id }, data: { integrity: next } })
  return { ok: true }
}

async function score(id: string, client: Partial<Integrity>) {
  const a = await db.assessment.findUniqueOrThrow({
    where: { id },
    include: { items: { orderBy: { order: 'asc' } }, candidate: true },
  })
  if (a.status !== 'IN_PROGRESS' && a.status !== 'SUBMITTED') return a
  const t = await now()
  await db.assessment.update({ where: { id }, data: { status: 'SUBMITTED', submittedAt: t } })
  const stored = json<Integrity>(a.integrity, { tabSwitches: 0, pastes: 0, fullscreenExits: 0, flags: [] })
  const integ = {
    tabSwitches: Math.max(stored.tabSwitches, client.tabSwitches ?? 0),
    pastes: Math.max(stored.pastes, client.pastes ?? 0),
    fullscreenExits: Math.max(stored.fullscreenExits, client.fullscreenExits ?? 0),
  }
  let total: number
  let rubric: InterviewRubric | null = null
  const flags: string[] = []
  if (a.type === 'EXAM') {
    const mcq = a.items.filter((i) => i.kind === 'MCQ')
    let correct = 0
    for (const i of mcq) {
      const right = i.response !== null && Number(i.response) === i.correctIndex
      if (right) correct++
      await db.assessmentItem.update({ where: { id: i.id }, data: { itemScore: right ? 100 : 0 } })
    }
    const taskItem = a.items.find((i) => i.kind === 'SHORT_TASK')
    let taskScore = 0
    if (taskItem) {
      const bank = taskItem.bankItemId
        ? await db.questionBankItem.findUnique({ where: { id: taskItem.bankItemId } })
        : null
      const r = await ai.scoreShortTask(
        taskItem.prompt,
        taskItem.response ?? '',
        json<{ keywords?: string[] }>(bank?.rubricHints, {}).keywords ?? [],
      )
      taskScore = r.score
      await db.assessmentItem.update({
        where: { id: taskItem.id },
        data: { itemScore: r.score, feedback: r.feedback },
      })
    }
    total = Math.round(0.8 * (correct / Math.max(1, mcq.length)) * 100 + 0.2 * taskScore)
    const answeredTimes = mcq.filter((i) => i.response !== null).map((i) => i.timeSpentSec ?? 0)
    if (integ.pastes > 0) flags.push('PASTE_IN_TASK')
    if (answeredTimes.length >= 5 && answeredTimes.reduce((s, x) => s + x, 0) / answeredTimes.length < 3)
      flags.push('ANSWER_TOO_FAST')
  } else {
    const answers: string[] = []
    for (const i of a.items) {
      const tr = await ai.transcribe(i.responseVideoKey, i.response)
      answers.push(i.response?.trim() ? i.response : tr)
      await db.assessmentItem.update({
        where: { id: i.id },
        data: { transcript: i.response?.trim() ? i.response : tr },
      })
    }
    rubric = await ai.scoreInterview(answers.filter(Boolean))
    total = interviewScore(rubric)
  }
  if (integ.tabSwitches >= 3) flags.unshift('TAB_SWITCH_3_PLUS')
  const status = flags.length ? 'FLAGGED' : 'SCORED'
  const updated = await db.assessment.update({
    where: { id },
    data: {
      score: total,
      verdict: verdictFor(total),
      rubric: rubric ?? undefined,
      integrity: { ...integ, flags },
      status,
      scoredAt: t,
      expiresAt: addHours(t, 365 * 24),
      retakeAvailableAt: addHours(t, (a.type === 'EXAM' ? 30 : 14) * 24),
    },
  })
  if (a.type === 'EXAM' && status === 'SCORED') await applyBadge(a.candidateId, a.skillId!, total, t)
  if (status === 'FLAGGED')
    await notifyMany(await adminUserIds(), 'ASSESSMENT_FLAGGED', {
      title: 'Assessment flagged',
      body: `${a.candidate.firstName} ${a.candidate.lastName.slice(0, 1)}.: ${flags.join(', ')}.`,
      href: '/admin/assessments',
    })
  await track(
    'assessment_completed',
    { type: a.type, score: total, verdict: verdictFor(total), flagged: flags.length > 0 },
    { userId: a.candidate.userId, role: 'CANDIDATE' },
  )
  return updated
}

async function applyBadge(candidateId: string, skillId: string, total: number, t: Date) {
  if (total < 70) return
  await db.candidateSkill.updateMany({
    where: { candidateId, skillId },
    data: { verifiedBy: 'EXAM', examScore: total, verifiedAt: t },
  })
  await refreshStrength(candidateId)
  await track('skill_verified', { skill: skillId, source: 'EXAM' })
}

export async function submitAssessment(candidateId: string, id: string, integ: Partial<Integrity>) {
  const a = await ownAssessment(candidateId, id)
  if (a.status !== 'IN_PROGRESS') return a
  return score(id, integ)
}

export async function setPublished(userId: string, candidateId: string, id: string, published: boolean) {
  const a = await ownAssessment(candidateId, id)
  const t = await now()
  if (published && (a.status !== 'SCORED' || (a.expiresAt && a.expiresAt <= t)))
    fail(
      'ASSESSMENT_NOT_PUBLISHABLE',
      a.status === 'EXPIRED' ? 'Expired. Retake to show it again.' : 'Pending review by the MIYO desk.',
    )
  await db.assessment.update({ where: { id }, data: { published } })
  await track('assessment_published', { type: a.type, published }, { userId, role: 'CANDIDATE' })
  return { published }
}

export async function requestHumanReview(userId: string, candidateId: string, id: string, note?: string) {
  const a = await ownAssessment(candidateId, id)
  if (!['SCORED'].includes(a.status)) fail('CONFLICT', 'You can ask for a review once the score is ready.')
  await db.assessment.update({
    where: { id },
    data: {
      status: 'HUMAN_REVIEW',
      humanReviewRequested: true,
      humanReviewNote: note?.trim().slice(0, 300) || null,
      published: false,
    },
  })
  await notifyMany(await adminUserIds(), 'HUMAN_REVIEW_REQUESTED', {
    title: 'Human review requested',
    body: `${a.type === 'EXAM' ? `${a.skill?.name} exam` : 'AI interview'} scored ${a.score}.`,
    href: '/admin/assessments',
  })
  await track('assessment_human_review_requested', {}, { userId, role: 'CANDIDATE' })
  return { status: 'HUMAN_REVIEW' }
}

export async function adminReview(
  adminId: string,
  id: string,
  action: 'CONFIRM' | 'ADJUST',
  newScore: number | undefined,
  note: string,
) {
  const a = await db.assessment.findUnique({ where: { id }, include: { candidate: true, skill: true } })
  if (!a) return fail('NOT_FOUND', 'Assessment not found.')
  if (!['FLAGGED', 'HUMAN_REVIEW'].includes(a.status))
    fail('CONFLICT', 'This assessment is not waiting for review.')
  if (!note.trim()) fail('NOTE_REQUIRED', 'Add a note for the candidate.')
  if (action === 'ADJUST' && (newScore === undefined || newScore < 0 || newScore > 100))
    fail('VALIDATION', 'Enter a score from 0 to 100.')
  const old = a.score ?? 0
  const next = action === 'ADJUST' ? newScore! : old
  const t = await now()
  const admin = await db.user.findUniqueOrThrow({ where: { id: adminId } })
  const integ = json<Integrity>(a.integrity, { tabSwitches: 0, pastes: 0, fullscreenExits: 0, flags: [] })
  await db.assessment.update({
    where: { id },
    data: {
      score: next,
      verdict: verdictFor(next),
      status: 'SCORED',
      reviewedById: adminId,
      reviewNote: note.trim(),
      integrity: { ...integ, flags: [] },
    },
  })
  if (a.type === 'EXAM' && a.skillId) {
    if (next >= 70) await applyBadge(a.candidateId, a.skillId, next, t)
    else
      await db.candidateSkill.updateMany({
        where: { candidateId: a.candidateId, skillId: a.skillId, verifiedBy: 'EXAM' },
        data: { verifiedBy: 'NONE', examScore: null, verifiedAt: null },
      })
  }
  const what = a.type === 'EXAM' ? `${a.skill?.name} exam` : 'interview'
  const body =
    next !== old
      ? `${admin.fullName.split(' ')[0]} from the MIYO desk reviewed your ${what}. Score changed from ${old} to ${next}. Note: "${note.trim()}"`
      : `${admin.fullName.split(' ')[0]} from the MIYO desk reviewed your ${what}. Score confirmed at ${next}. Note: "${note.trim()}"`
  await notifier.notify(a.candidate.userId, 'ASSESSMENT_REVIEWED', {
    title: 'Score reviewed',
    body,
    href: `/c/assessments/${id}/result`,
  })
  await audit(
    adminId,
    'assessment.review',
    'ASSESSMENT',
    id,
    { score: old, status: a.status },
    { score: next, action, note },
  )
  await track('assessment_reviewed', { action, delta: next - old }, { userId: adminId, role: 'ADMIN' })
  return { score: next }
}
