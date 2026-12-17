import { currentWorkspace } from '../workspace'
import { db, json } from '../db'
import { now, addHours } from '../clock'
import { track } from '../events'
import { audit } from '../audit'
import { ai } from '../adapters/ai'
import { storage } from '../adapters/storage'
import { notifier, notifyMany } from '../adapters/notifications'
import { processVideo } from '../media'
import { adminUserIds } from './company'
import { refreshStrength } from './candidate'
import { fail } from '@/lib/errors'
import { buildVtt, changeRatio, containsProfanity, PITCH_PROMPTS, type PromptRange } from '@/lib/transcript'
import { formatDate } from '@/lib/dates'

export async function profileForUser(userId: string) {
  const p = await db.candidateProfile.findUnique({ where: { userId } })
  if (!p) return fail('FORBIDDEN', 'Finish onboarding first.')
  return p
}

export async function pitchLock(candidateId: string) {
  const t = await now()
  const p = await db.candidateProfile.findUniqueOrThrow({ where: { id: candidateId } })
  const inReview = await db.pitch.findFirst({ where: { candidateId, status: 'SUBMITTED' } })
  if (inReview)
    return {
      locked: true,
      reason: 'Your pitch is with the MIYO desk. You can record a new one after the review.',
    }
  if (p.nextPitchAllowedAt && p.nextPitchAllowedAt > t)
    return { locked: true, reason: `You can record a new pitch from ${formatDate(p.nextPitchAllowedAt)}.` }
  return { locked: false, reason: null }
}

export async function createDraft(candidateId: string) {
  const lock = await pitchLock(candidateId)
  if (lock.locked) fail('PITCH_LOCKED', lock.reason!)
  await db.pitch.deleteMany({ where: { candidateId, status: 'DRAFT' } })
  const last = await db.pitch.findFirst({ where: { candidateId }, orderBy: { version: 'desc' } })
  const pitch = await db.pitch.create({
    data: { candidateId, version: (last?.version ?? 0) + 1, status: 'DRAFT' },
  })
  return { pitchId: pitch.id, uploadUrl: `/api/pitch/${pitch.id}/upload` }
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

export async function uploadPitch(
  candidateId: string,
  pitchId: string,
  files: { data: Buffer; ext: string }[],
  method: 'RECORD' | 'UPLOAD',
) {
  const pitch = await db.pitch.findFirst({ where: { id: pitchId, candidateId, status: 'DRAFT' } })
  if (!pitch) return fail('NOT_FOUND', 'Start a new recording first.')
  if (!files.length) return fail('VALIDATION', 'No video was received. Try again.')
  if (files.some((f) => f.data.length > 100 * 1024 * 1024)) fail('TOO_LARGE', 'Pitches can be up to 100 MB.')
  const out = await processVideo(files)
  if (out.total > 60.5) fail('TOO_LONG', `This video is ${fmt(out.total)}. Pitches can be up to 60 seconds.`)
  let at = 0
  const prompts: PromptRange[] =
    method === 'RECORD' && out.durations.length === 3
      ? PITCH_PROMPTS.map((p, i) => {
          const r = {
            key: p.key,
            label: p.label,
            startSec: Math.round(at * 10) / 10,
            endSec: Math.round((at + out.durations[i]) * 10) / 10,
          }
          at += out.durations[i]
          return r
        })
      : PITCH_PROMPTS.map((p, i) => ({
          key: p.key,
          label: p.label,
          startSec: Math.round(((out.total * i) / 3) * 10) / 10,
          endSec: Math.round(((out.total * (i + 1)) / 3) * 10) / 10,
        }))
  // The sample transcriber returns made-up words. A real person's pitch never gets words they did not say:
  // without a real transcriber, they type their own transcript before submitting.
  const real = (await currentWorkspace()) === 'LIVE'
  const transcript = real && ai.name === 'mock' ? '' : await ai.transcribe(null, null)
  const quotes = transcript ? await ai.summarisePitch(transcript) : []
  const videoKey = `pitches/${candidateId}/v${pitch.version}.mp4`
  const posterKey = out.poster ? `posters/${candidateId}/v${pitch.version}.jpg` : null
  await storage.putObject(videoKey, out.video, 'video/mp4')
  if (out.poster && posterKey) await storage.putObject(posterKey, out.poster, 'image/jpeg')
  await db.pitch.update({
    where: { id: pitch.id },
    data: {
      videoKey,
      posterKey,
      durationSec: Math.round(out.total),
      prompts,
      transcript,
      originalTranscript: transcript,
      captionsVtt: buildVtt([transcript, '', ''], prompts),
      pullQuote: quotes[0] ?? '',
      method,
      hasAudio: out.hasAudio,
    },
  })
  await track('pitch_uploaded', {
    durationSec: Math.round(out.total),
    sizeMb: Math.round(files.reduce((s, f) => s + f.data.length, 0) / 1e5) / 10,
    method,
  })
  return { pitchId: pitch.id, durationSec: Math.round(out.total) }
}

export async function pitchDetail(candidateId: string, pitchId: string) {
  const p = await db.pitch.findFirst({ where: { id: pitchId, candidateId } })
  if (!p) return fail('NOT_FOUND', 'Pitch not found.')
  return p
}

export async function editPitch(
  candidateId: string,
  pitchId: string,
  input: { transcript?: string; pullQuote?: string },
) {
  const p = await pitchDetail(candidateId, pitchId)
  if (p.status !== 'DRAFT') fail('CONFLICT', 'Only a draft pitch can be edited.')
  const data: { transcript?: string; pullQuote?: string; captionsVtt?: string } = {}
  if (input.transcript !== undefined) {
    // An empty original means nobody transcribed it: the person writes their own.
    if (p.originalTranscript && changeRatio(p.originalTranscript, input.transcript) > 0.1)
      fail(
        'TRANSCRIPT_EDIT_TOO_LARGE',
        'Transcript edits are for typos. To change what you said, record again.',
      )
    data.transcript = input.transcript
    data.captionsVtt = buildVtt([input.transcript, '', ''], json(p.prompts, []))
  }
  if (input.pullQuote !== undefined) {
    const t = data.transcript ?? p.transcript
    if (!t.includes(input.pullQuote.trim())) fail('VALIDATION', 'Pick a sentence from your transcript.')
    data.pullQuote = input.pullQuote.trim()
  }
  return db.pitch.update({ where: { id: p.id }, data })
}

export function autoChecks(p: { durationSec: number; hasAudio: boolean; transcript: string }) {
  return {
    lengthOk: p.durationSec >= 15 && p.durationSec <= 60,
    audioOk: p.hasAudio,
    faceDetected: true,
    profanity: containsProfanity(p.transcript),
  }
}

export async function submitPitch(candidateId: string, pitchId: string, userId: string) {
  const pitch = await db.pitch.findFirst({ where: { id: pitchId, candidateId, status: 'DRAFT' } })
  if (!pitch || !pitch.videoKey) return fail('NOT_FOUND', 'Record or upload your pitch first.')
  if (await db.pitch.findFirst({ where: { candidateId, status: 'SUBMITTED' } }))
    fail(
      'PITCH_ALREADY_IN_REVIEW',
      'Your pitch is with the MIYO desk. You can record a new one after the review.',
    )
  const checks = autoChecks(pitch)
  if (!checks.lengthOk || !checks.audioOk || checks.profanity) {
    await db.pitch.update({ where: { id: pitch.id }, data: { autoChecks: checks } })
    const failed = Object.entries({
      lengthOk: !checks.lengthOk,
      audioOk: !checks.audioOk,
      profanity: checks.profanity,
    })
      .filter(([, v]) => v)
      .map(([k]) => k)
    await track('pitch_auto_check_failed', { failed }, { userId })
    const message = !checks.audioOk
      ? "We couldn't hear any audio. Check your microphone and record again."
      : !checks.lengthOk
        ? `Your pitch is ${pitch.durationSec} seconds. It needs to be between 15 and 60 seconds.`
        : 'Your transcript has words we can’t publish. Record again without them.'
    return fail('AUTO_CHECK_FAILED', message, { checks })
  }
  const t = await now()
  const profile = await db.candidateProfile.findUniqueOrThrow({ where: { id: candidateId } })
  await db.pitch.update({
    where: { id: pitch.id },
    data: { status: 'SUBMITTED', submittedAt: t, autoChecks: checks },
  })
  if (profile.visibility !== 'PUBLISHED')
    await db.candidateProfile.update({ where: { id: candidateId }, data: { visibility: 'IN_REVIEW' } })
  await notifyMany(await adminUserIds(), 'PITCH_SUBMITTED', {
    title: 'Pitch to review',
    body: `${profile.firstName} ${profile.lastName.slice(0, 1)}. submitted a ${pitch.durationSec}-second pitch.`,
    href: '/admin/pitches',
  })
  await audit(userId, 'pitch.submit', 'PITCH', pitch.id, { status: 'DRAFT' }, { status: 'SUBMITTED' })
  await track(
    'pitch_submitted',
    { durationSec: pitch.durationSec, method: pitch.method },
    { userId, role: 'CANDIDATE' },
  )
  return { status: 'SUBMITTED' }
}

export async function publishPitch(candidateId: string, pitchId: string, userId: string) {
  const pitch = await db.pitch.findFirst({ where: { id: pitchId, candidateId } })
  if (!pitch || pitch.status !== 'APPROVED')
    return fail('PITCH_NOT_APPROVED', 'Your pitch needs MIYO approval before you publish it.')
  const p = await db.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    include: { skills: true },
  })
  if (!p.skills.length || !p.expectedPayMinor)
    fail('NOT_PUBLISHABLE', 'Add at least one skill and your pay before you publish.')
  const t = await now()
  await db.$transaction([
    db.pitch.updateMany({ where: { candidateId, status: 'PUBLISHED' }, data: { status: 'ARCHIVED' } }),
    db.pitch.update({ where: { id: pitch.id }, data: { status: 'PUBLISHED', publishedAt: t } }),
    db.candidateProfile.update({
      where: { id: candidateId },
      data: {
        visibility: p.visibility === 'PAUSED' ? 'PAUSED' : 'PUBLISHED',
        publishedAt: p.publishedAt ?? t,
        lastActiveAt: t,
      },
    }),
  ])
  await refreshStrength(candidateId)
  await track('pitch_published', {}, { userId, role: 'CANDIDATE' })
  return { visibility: 'PUBLISHED' }
}

export async function setVisibility(candidateId: string, action: 'pause' | 'resume', userId: string) {
  const p = await db.candidateProfile.findUniqueOrThrow({ where: { id: candidateId } })
  if (action === 'pause') {
    if (p.visibility !== 'PUBLISHED') fail('CONFLICT', 'Only a published profile can be paused.')
    await db.candidateProfile.update({ where: { id: candidateId }, data: { visibility: 'PAUSED' } })
    await track('profile_paused', {}, { userId, role: 'CANDIDATE' })
    return { visibility: 'PAUSED' }
  }
  if (p.visibility !== 'PAUSED') fail('CONFLICT', 'Your profile is not paused.')
  const live = await db.pitch.findFirst({ where: { candidateId, status: 'PUBLISHED' } })
  if (!live) fail('NOT_PUBLISHABLE', 'Publish an approved pitch first.')
  await db.candidateProfile.update({
    where: { id: candidateId },
    data: { visibility: 'PUBLISHED', lastActiveAt: await now() },
  })
  await track('profile_resumed', {}, { userId, role: 'CANDIDATE' })
  return { visibility: 'PUBLISHED' }
}

export async function reviewPitch(
  adminId: string,
  pitchId: string,
  decision: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED',
  note?: string,
) {
  const pitch = await db.pitch.findUnique({
    where: { id: pitchId },
    include: { candidate: { include: { user: true } } },
  })
  if (!pitch || pitch.status !== 'SUBMITTED') return fail('CONFLICT', 'This pitch is not waiting for review.')
  if (decision !== 'APPROVED' && !note?.trim())
    fail('NOTE_REQUIRED', 'Add a note so the candidate knows what to change.')
  const t = await now()
  const admin = await db.user.findUniqueOrThrow({ where: { id: adminId } })
  await db.pitch.update({
    where: { id: pitch.id },
    data: { status: decision, reviewedById: adminId, reviewNote: note?.trim() || null, reviewedAt: t },
  })
  const c = pitch.candidate
  const hasLive = await db.pitch.findFirst({ where: { candidateId: c.id, status: 'PUBLISHED' } })
  if (decision === 'REJECTED')
    await db.candidateProfile.update({
      where: { id: c.id },
      data: { nextPitchAllowedAt: addHours(t, 24), visibility: hasLive ? c.visibility : 'DRAFT' },
    })
  if (decision === 'CHANGES_REQUESTED' && !hasLive)
    await db.candidateProfile.update({ where: { id: c.id }, data: { visibility: 'DRAFT' } })
  const first = admin.fullName.split(' ')[0]
  const body =
    decision === 'APPROVED'
      ? 'Your pitch is approved. Publish it to appear in company decks.'
      : decision === 'CHANGES_REQUESTED'
        ? `${first} from the MIYO desk asked for a retake: "${note!.trim()}"`
        : `${first} from the MIYO desk could not approve your pitch: "${note!.trim()}" You can record a new one after 24 hours.`
  await notifier.notify(c.userId, 'PITCH_REVIEWED', {
    title:
      decision === 'APPROVED'
        ? 'Pitch approved'
        : decision === 'CHANGES_REQUESTED'
          ? 'Retake requested'
          : 'Pitch not approved',
    body,
    href: '/c/home',
  })
  await audit(
    adminId,
    `pitch.${decision === 'APPROVED' ? 'approve' : decision === 'REJECTED' ? 'reject' : 'request_changes'}`,
    'PITCH',
    pitch.id,
    { status: 'SUBMITTED' },
    { status: decision, note },
  )
  await track(
    'pitch_reviewed',
    {
      decision,
      hoursToReview: pitch.submittedAt
        ? Math.round((t.getTime() - pitch.submittedAt.getTime()) / 36e5)
        : null,
    },
    { userId: adminId, role: 'ADMIN' },
  )
  return { status: decision }
}
