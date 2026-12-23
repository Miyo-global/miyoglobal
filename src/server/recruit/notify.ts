import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "../db";
import { recNotifications, recStaff, recUsers, type StaffRole } from "../db/recruit-schema";
import type { Q } from "./audit";
import type { Actor } from "./authz";

type Note = { title: string; body?: string; href?: string };

export async function notify(q: Q, userIds: (string | null | undefined)[], n: Note) {
  const ids = [...new Set(userIds.filter((x): x is string => Boolean(x)))];
  if (ids.length) await q.insert(recNotifications).values(ids.map((userId) => ({ userId, title: n.title, body: n.body ?? "", href: n.href ?? "" })));
}

export async function notifyStaff(q: Q, roles: StaffRole[], n: Note) {
  const rows = await q.select({ id: recStaff.userId }).from(recStaff).innerJoin(recUsers, eq(recUsers.id, recStaff.userId)).where(and(inArray(recStaff.role, roles), isNull(recUsers.suspendedAt)));
  await notify(q, rows.map((r) => r.id), n);
}

export async function myNotifications(actor: Actor, limit = 50) {
  return db.select().from(recNotifications).where(eq(recNotifications.userId, actor.userId)).orderBy(desc(recNotifications.createdAt)).limit(limit);
}

export async function unreadCount(actor: Actor): Promise<number> {
  const [{ n }] = await db.select({ n: count() }).from(recNotifications).where(and(eq(recNotifications.userId, actor.userId), isNull(recNotifications.readAt)));
  return n;
}

export async function markAllRead(actor: Actor) {
  await db.update(recNotifications).set({ readAt: new Date() }).where(and(eq(recNotifications.userId, actor.userId), isNull(recNotifications.readAt)));
}
