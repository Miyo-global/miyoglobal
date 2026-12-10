import { db } from '../db'
import { now, addHours } from '../clock'

export async function queueCounts() {
  const t = await now()
  const [pitches, verification, assessments, select, reports, certificates, payments] = await Promise.all([
    db.pitch.count({ where: { status: 'SUBMITTED' } }),
    db.verificationCase.count({ where: { status: { in: ['MANUAL_REVIEW', 'INFO_REQUESTED'] } } }),
    db.assessment.count({ where: { status: { in: ['FLAGGED', 'HUMAN_REVIEW'] } } }),
    db.selectRequest.count({
      where: { status: { in: ['SUBMITTED', 'IN_PROGRESS'] }, dueAt: { lte: addHours(t, 48) } },
    }),
    db.report.count({ where: { status: 'OPEN' } }),
    db.certificate.count({ where: { status: 'PENDING' } }),
    db.payment.count({ where: { status: 'PENDING' } }),
  ])
  return { pitches, verification, assessments, select, reports, certificates, payments }
}
