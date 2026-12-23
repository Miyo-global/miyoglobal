import { and, count, desc, eq, gte, ilike, lt, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "../db";
import { recApplications, recAuditEvents, recCompanies, recJobRevisions, recJobs, recRequirements } from "../db/recruit-schema";
import { can, need, type Actor } from "./authz";
import { like } from "./jobs";
import { PAGE_SIZE } from "./paging";

export type AuditFilter = { q?: string; from?: string; to?: string; actor?: string; role?: string; action?: string; resource?: string; resourceId?: string; before?: number };

const day = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? new Date(`${s}T00:00:00Z`) : null);

/** Newest first, paged by sequence number so new events never shift a page. Admin and Superadmin only. */
export async function searchAudit(actor: Actor, f: AuditFilter = {}) {
  await need(actor, "audit.view", "audit");
  const e = recAuditEvents;
  const where: (SQL | undefined)[] = [];
  if (f.q?.trim()) where.push(or(ilike(e.actorLabel, like(f.q)), ilike(e.action, like(f.q)), ilike(e.resourceId, like(f.q)), ilike(e.requestId, like(f.q)), ilike(sql`${e.metadata}->>'ref'`, like(f.q))));
  const from = day(f.from), to = day(f.to);
  if (from) where.push(gte(e.at, from));
  if (to) where.push(lt(e.at, new Date(to.getTime() + 86_400_000)));
  if (f.actor?.trim()) where.push(or(ilike(e.actorLabel, like(f.actor)), eq(e.actorId, f.actor)));
  if (f.role) where.push(eq(e.actorRole, f.role));
  if (f.action) where.push(eq(e.action, f.action));
  if (f.resource) where.push(eq(e.resourceType, f.resource));
  if (f.resourceId) where.push(eq(e.resourceId, f.resourceId));
  if (Number.isSafeInteger(f.before) && f.before! > 0) where.push(lte(e.seq, f.before!));
  const rows = await db.select().from(e).where(and(...where)).orderBy(desc(e.seq)).limit(PAGE_SIZE + 1);
  return { rows: rows.slice(0, PAGE_SIZE), next: rows[PAGE_SIZE]?.seq ?? null };
}

export async function auditOptions(actor: Actor) {
  await need(actor, "audit.view", "audit");
  const [actions, resources, roles] = await Promise.all([
    db.selectDistinct({ v: recAuditEvents.action }).from(recAuditEvents).orderBy(recAuditEvents.action),
    db.selectDistinct({ v: recAuditEvents.resourceType }).from(recAuditEvents).orderBy(recAuditEvents.resourceType),
    db.selectDistinct({ v: recAuditEvents.actorRole }).from(recAuditEvents).orderBy(recAuditEvents.actorRole),
  ]);
  return { actions: actions.map((r) => r.v), resources: resources.map((r) => r.v), roles: roles.map((r) => r.v) };
}

const tally = (rows: { status: string; n: number }[]) => Object.fromEntries(rows.map((r) => [r.status, r.n])) as Record<string, number>;

/** Real counts, limited to what this person can open. */
export async function dashboard(actor: Actor) {
  await need(actor, "desk.view", "dashboard");
  const all = can(actor, "jobs.viewAll");
  const mine = all ? undefined : eq(recJobs.managerId, actor.userId);
  const [jobs, applications, revisions, requirements, companies, recent] = await Promise.all([
    db.select({ status: recJobs.status, n: count() }).from(recJobs).where(mine).groupBy(recJobs.status),
    db.select({ status: recApplications.status, n: count() }).from(recApplications).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(mine).groupBy(recApplications.status),
    db.select({ id: recJobRevisions.id, jobId: recJobs.id, title: recJobs.title, ref: recJobs.ref, createdAt: recJobRevisions.createdAt }).from(recJobRevisions).innerJoin(recJobs, eq(recJobs.id, recJobRevisions.jobId)).where(and(eq(recJobRevisions.status, "PENDING"), mine)).orderBy(desc(recJobRevisions.createdAt)).limit(10),
    db.select({ status: recRequirements.status, n: count() }).from(recRequirements).where(all ? undefined : eq(recRequirements.managerId, actor.userId)).groupBy(recRequirements.status),
    all ? db.select({ status: recCompanies.status, n: count() }).from(recCompanies).groupBy(recCompanies.status) : Promise.resolve([]),
    can(actor, "audit.view") ? db.select({ id: recAuditEvents.id, at: recAuditEvents.at, actor: recAuditEvents.actorLabel, action: recAuditEvents.action, resource: recAuditEvents.resourceType, outcome: recAuditEvents.outcome }).from(recAuditEvents).orderBy(desc(recAuditEvents.seq)).limit(8) : Promise.resolve([]),
  ]);
  const approvals = await db.select({ id: recJobs.id, title: recJobs.title, ref: recJobs.ref, updatedAt: recJobs.updatedAt }).from(recJobs).where(and(eq(recJobs.status, "PENDING_APPROVAL"), mine)).orderBy(desc(recJobs.updatedAt)).limit(10);
  return { jobs: tally(jobs), applications: tally(applications), requirements: tally(requirements), companies: tally(companies), revisions, approvals, recent };
}
