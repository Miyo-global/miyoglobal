import { db, type Tx } from './db'

export async function audit(
  actorUserId: string,
  action: string,
  targetType: string,
  targetId: string,
  before?: unknown,
  after?: unknown,
  tx: Tx = db,
) {
  await tx.auditLog.create({
    data: {
      actorUserId,
      action,
      targetType,
      targetId,
      before: before === undefined ? undefined : (JSON.parse(JSON.stringify(before)) as object),
      after: after === undefined ? undefined : (JSON.parse(JSON.stringify(after)) as object),
    },
  })
}
