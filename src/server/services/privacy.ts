import { db } from '../db'
import { storage } from '../adapters/storage'
import { audit } from '../audit'
import { currentWorkspace } from '../workspace'
import { fail } from '@/lib/errors'

/** A verified person asks for their data or for erasure. The request is recorded and handled by the desk. */
export async function recordRequest(userId: string, kind: 'EXPORT' | 'ERASURE', note?: string) {
  if ((await currentWorkspace()) !== 'LIVE') return null
  const open = await db.dataRequest.findFirst({ where: { userId, kind, status: 'RECEIVED' } })
  return open ?? db.dataRequest.create({ data: { userId, kind, note: note ?? null } })
}

/**
 * Completes an erasure for a verified person. Personal details are overwritten, stored files are deleted, and
 * the sign-in account is removed, so the address can register again as a new person. Records the law or the
 * other party needs (invoices, receipts, audit entries, a company's own notes) stay, tied to a person who is
 * now anonymous. What stays is listed on /legal/privacy.
 */
export async function completeErasure(requestId: string, adminId: string) {
  const r = await db.dataRequest.findUnique({ where: { id: requestId }, include: { user: true } })
  if (!r || r.kind !== 'ERASURE') return fail('NOT_FOUND', 'Request not found.')
  if (r.status === 'COMPLETED') return { erased: true }
  const u = r.user
  if (u.workspace !== 'LIVE') return fail('FORBIDDEN', 'Sample people are fictional and are not erased.')
  const p = await db.candidateProfile.findUnique({
    where: { userId: u.id },
    include: { pitches: true, certificates: true, assessments: { include: { items: true } } },
  })
  const sent = await db.message.findMany({ where: { senderUserId: u.id } })
  const keys = [
    p?.resumeKey,
    p?.photoKey,
    ...(p?.pitches.flatMap((x) => [x.videoKey, x.posterKey]) ?? []),
    ...(p?.certificates.map((c) => c.fileKey) ?? []),
    ...(p?.assessments.flatMap((a) => a.items.map((i) => i.responseVideoKey)) ?? []),
    ...sent.map((m) => m.videoKey),
  ].filter((k): k is string => !!k && !k.startsWith('fixtures/'))
  const gone = `erased-${u.id}@erased.invalid`
  await db.$transaction(async (tx) => {
    if (p) {
      await tx.candidateProfile.update({
        where: { id: p.id },
        data: {
          firstName: 'Erased',
          lastName: 'person',
          phone: null,
          linkedinUrl: null,
          portfolioUrl: null,
          resumeKey: null,
          photoKey: null,
          headline: '',
          whatIBring: null,
          projectProud: null,
          myJourney: null,
          visibility: 'DRAFT',
        },
      })
      await tx.pitch.updateMany({
        where: { candidateId: p.id },
        data: { videoKey: null, posterKey: null, transcript: '', captionsVtt: '', pullQuote: '' },
      })
      await tx.assessmentItem.updateMany({
        where: { assessment: { candidateId: p.id } },
        data: { responseVideoKey: null, transcript: null, response: null },
      })
      await tx.experience.deleteMany({ where: { candidateId: p.id } })
      await tx.certificate.deleteMany({ where: { candidateId: p.id } })
    }
    await tx.message.updateMany({
      where: { senderUserId: u.id },
      data: { body: "Removed at the sender's request.", videoKey: null },
    })
    await tx.user.update({
      where: { id: u.id },
      data: {
        email: gone,
        fullName: 'Erased person',
        authUserId: null,
        deletedAt: u.deletedAt ?? new Date(),
        status: 'SUSPENDED',
      },
    })
    await tx.emailDelivery.updateMany({ where: { userId: u.id }, data: { to: gone, subject: '' } })
    if (u.authUserId) await tx.authUser.deleteMany({ where: { id: u.authUserId } })
    await tx.dataRequest.update({
      where: { id: r.id },
      data: { status: 'COMPLETED', completedAt: new Date(), handledById: adminId },
    })
  })
  for (const k of keys) await storage.delete(k).catch(() => undefined)
  await audit(adminId, 'privacy.erase', 'USER', u.id, undefined, { files: keys.length })
  return { erased: true, files: keys.length }
}

export async function completeExport(requestId: string, adminId: string) {
  const r = await db.dataRequest.update({
    where: { id: requestId },
    data: { status: 'COMPLETED', completedAt: new Date(), handledById: adminId },
  })
  await audit(adminId, 'privacy.export', 'USER', r.userId)
  return { done: true }
}
