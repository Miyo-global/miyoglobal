import { and, asc, count, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { citiesOf, deriveLevel, parseBody, slugify, SECTORS, sortNewest, summaryOf, type Job as PublicJob, type SectorSlug } from "@/lib/jobs";
import { db } from "../db";
import { recApplications, recJobAssignments, recJobRevisions, recJobs, recRequirements, recStaff, recUsers, JOB_STATUSES, type JobContent, type JobStatus } from "../db/recruit-schema";
import { audit, type AuditSource, type Tx } from "./audit";
import { can, deny, need, type Actor } from "./authz";
import { fail } from "./errors";
import { notify, notifyStaff } from "./notify";
import { PAGE_SIZE, paged } from "./paging";

export const WORK_MODES = ["On-site", "Hybrid", "Remote"] as const;
export const EMPLOYMENT_TYPES = ["Permanent", "Contract", "Contract-to-hire", "Internship"] as const;
export const CURRENCIES = ["INR", "AED", "USD"] as const;

const line = (max: number) => z.string().trim().max(max).default("");
const list = z.array(z.string().trim().min(1).max(300)).max(40).default([]);
const amount = z.number().int().min(0).max(1_000_000_000).nullable().default(null);
const years = z.number().min(0).max(60).nullable().default(null);
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);

export const JobInput = z
  .object({
    title: z.string().trim().min(3, "Give the job a title.").max(160),
    companyName: line(160),
    showCompany: z.boolean().default(false),
    description: line(20_000),
    responsibilities: list, requiredSkills: list, preferredSkills: list, qualifications: list,
    experienceMin: years, experienceMax: years,
    salaryMin: amount, salaryMax: amount,
    salaryCurrency: z.enum(CURRENCIES).default("INR"),
    showSalary: z.boolean().default(false),
    location: line(160), country: line(80),
    workMode: z.union([z.enum(WORK_MODES), z.literal("")]).default(""),
    employmentType: z.union([z.enum(EMPLOYMENT_TYPES), z.literal("")]).default(""),
    sector: z.enum(SECTORS.map((s) => s.slug) as [SectorSlug, ...SectorSlug[]], "Pick a sector."),
    department: line(120),
    openings: z.number().int().min(1, "Openings must be at least 1.").max(5000).default(1),
    deadline: z.string().refine((s) => s === "" || isDay(s), "Use a real date for the deadline.").default(""),
  })
  .strict()
  .refine((v) => v.experienceMin === null || v.experienceMax === null || v.experienceMin <= v.experienceMax, "Minimum experience is above the maximum.")
  .refine((v) => v.salaryMin === null || v.salaryMax === null || v.salaryMin <= v.salaryMax, "Minimum salary is above the maximum.");

export function parseJob(raw: unknown): JobContent {
  const r = JobInput.safeParse(raw);
  return r.success ? r.data : fail("INVALID", r.error.issues[0].message);
}

/** Today in India, where the desk works. Deadlines are inclusive. */
export const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const openNow = () => and(eq(recJobs.status, "PUBLISHED"), or(eq(recJobs.deadline, ""), sql`${recJobs.deadline} >= ${today()}`));
export const isOpen = (j: { status: JobStatus; deadline: string | null }) => j.status === "PUBLISHED" && (!j.deadline || j.deadline >= today());

type JobRow = typeof recJobs.$inferSelect;
const owns = (actor: Actor, j: { managerId: string | null }) => can(actor, "jobs.viewAll") || (actor.role === "MANAGER" && j.managerId === actor.userId);
const snapshot = (j: JobRow) => ({ ...j.content, status: j.status, internalNotes: j.internalNotes });
const STALE = "Someone else changed this job while you were working. Reload to see their version, then make your change again.";

function readyToPublish(c: JobContent) {
  if (c.description.length < 40) fail("INVALID", "Write a fuller job description before sending it on.");
  if (!c.location) fail("INVALID", "Add a location first.");
  if (c.deadline && c.deadline < today()) fail("INVALID", "The application deadline has passed. Change it first.");
}

/** Locks the job and checks that this person may work on it. Unassigned jobs look missing to a Manager. */
async function lockJob(tx: Tx, actor: Actor, id: string, action: string, version?: number): Promise<JobRow> {
  const [job] = await tx.select().from(recJobs).where(eq(recJobs.id, id)).for("update");
  if (!job || !owns(actor, job)) return deny(actor, action, "job", id, true);
  if (version !== undefined && job.version !== version) fail("CONFLICT", STALE);
  return job;
}

async function addRevision(tx: Tx, jobId: string, v: { status: "APPLIED" | "PENDING"; content: JobContent; baseVersion: number; createdBy: string | null }) {
  const [{ n }] = await tx.select({ n: sql<number>`coalesce(max(${recJobRevisions.number}), 0)::int` }).from(recJobRevisions).where(eq(recJobRevisions.jobId, jobId));
  await tx.insert(recJobRevisions).values({ jobId, number: n + 1, ...v });
}

async function assertManager(tx: Tx, id: string) {
  const [m] = await tx.select({ id: recStaff.userId }).from(recStaff).innerJoin(recUsers, eq(recUsers.id, recStaff.userId)).where(and(eq(recStaff.userId, id), eq(recStaff.role, "MANAGER"), isNull(recUsers.suspendedAt))).for("share", { of: recStaff });
  if (!m) fail("INVALID", "Pick an active Manager.");
}

/** Inserts a draft with its first revision. Shared by the desk form, "duplicate" and nothing else. */
async function insertDraft(tx: Tx, actor: Actor, content: JobContent, extra: { internalNotes?: string; managerId?: string | null; requirementId?: string | null; companyId?: string | null }) {
  const [{ n }] = (await tx.execute<{ n: string }>(sql`select nextval('rec_job_ref_seq')::text as n`)).rows;
  const ref = `MG${n}`;
  const managerId = actor.role === "MANAGER" ? actor.userId : extra.managerId || null;
  if (managerId && managerId !== actor.userId) await assertManager(tx, managerId);
  const [job] = await tx
    .insert(recJobs)
    .values({ ref, slug: `${slugify(content.title) || "role"}-${ref.toLowerCase()}`, content, internalNotes: extra.internalNotes ?? "", managerId, requirementId: extra.requirementId ?? null, companyId: extra.companyId ?? null, createdBy: actor.userId, updatedBy: actor.userId })
    .returning();
  await addRevision(tx, job.id, { status: "APPLIED", content, baseVersion: 1, createdBy: actor.userId });
  if (managerId) await tx.insert(recJobAssignments).values({ jobId: job.id, managerId, assignedBy: actor.userId });
  return job;
}

/** The company a job may be linked to through a requirement this person can work on. */
async function requirementCompany(tx: Tx, actor: Actor, id: string): Promise<string> {
  const [r] = await tx.select().from(recRequirements).where(eq(recRequirements.id, id));
  if (!r || (!can(actor, "requirements.manage") && r.managerId !== actor.userId)) return deny(actor, "job.create", "requirement", id, true);
  if (!["IN_REVIEW", "ACCEPTED"].includes(r.status)) fail("CONFLICT", "This company requirement is not open for new jobs.");
  return r.companyId;
}

export async function createJob(actor: Actor, raw: unknown, extra: { internalNotes?: string; managerId?: string; requirementId?: string } = {}) {
  await need(actor, "jobs.create", "job");
  const content = parseJob(raw);
  return db.transaction(async (tx) => {
    const companyId = extra.requirementId ? await requirementCompany(tx, actor, extra.requirementId) : null;
    const job = await insertDraft(tx, actor, content, { internalNotes: extra.internalNotes?.slice(0, 5000), managerId: extra.managerId, requirementId: extra.requirementId, companyId });
    await audit(tx, actor, { action: "job.create", resource: "job", resourceId: job.id, after: { ...snapshot(job), managerId: job.managerId }, metadata: { ref: job.ref, requirementId: extra.requirementId } });
    return job;
  });
}

/**
 * Saves an edit. Drafts change in place. A Manager's edit to a published job becomes a pending revision and the public
 * version stays; an Admin's edit to a published job applies at once.
 */
export async function updateJob(actor: Actor, id: string, version: number, raw: unknown, internalNotes?: string): Promise<{ result: "saved" | "pending" }> {
  await need(actor, "jobs.edit", "job", id);
  const content = parseJob(raw);
  return db.transaction(async (tx) => {
    const job = await lockJob(tx, actor, id, "job.update", version);
    const admin = can(actor, "jobs.publish");
    const notes = internalNotes === undefined ? job.internalNotes : internalNotes.trim().slice(0, 5000);
    if (job.status === "ARCHIVED") fail("CONFLICT", "Archived jobs cannot be edited. Duplicate it instead.");
    if (!admin && job.status === "PENDING_APPROVAL") fail("CONFLICT", "This job is waiting for approval. You can edit it again after the decision.");
    if (!admin && job.status === "CLOSED") fail("CONFLICT", "This job is closed. Ask an Admin to reopen it.");
    if (job.status === "PUBLISHED") readyToPublish(content);

    if (!admin && job.status === "PUBLISHED") {
      const [pending] = await tx.select().from(recJobRevisions).where(and(eq(recJobRevisions.jobId, id), eq(recJobRevisions.status, "PENDING")));
      // A new row each time, never an edit in place: an Admin approves exactly the text they were shown.
      if (pending) await tx.update(recJobRevisions).set({ status: "REJECTED", reviewedAt: new Date(), reviewNote: "Replaced by a newer change." }).where(eq(recJobRevisions.id, pending.id));
      await addRevision(tx, id, { status: "PENDING", content, baseVersion: job.version, createdBy: actor.userId });
      if (notes !== job.internalNotes) await tx.update(recJobs).set({ internalNotes: notes }).where(eq(recJobs.id, id));
      await audit(tx, actor, { action: "job.revision_submit", resource: "job", resourceId: id, before: { ...(pending?.content ?? job.content), internalNotes: job.internalNotes }, after: { ...content, internalNotes: notes }, metadata: { ref: job.ref } });
      await notifyStaff(tx, ["ADMIN", "SUPERADMIN"], { title: `Revision to review: ${job.title}`, body: `${actor.name} proposed changes to ${job.ref}.`, href: `/miyodesk/jobs/${id}` });
      return { result: "pending" as const };
    }

    const [next] = await tx.update(recJobs).set({ content, internalNotes: notes, version: job.version + 1, updatedBy: actor.userId, updatedAt: new Date() }).where(eq(recJobs.id, id)).returning();
    await addRevision(tx, id, { status: "APPLIED", content, baseVersion: job.version, createdBy: actor.userId });
    await audit(tx, actor, { action: "job.update", resource: "job", resourceId: id, before: snapshot(job), after: snapshot(next), metadata: { ref: job.ref } });
    return { result: "saved" as const };
  });
}

const MOVES: Record<"submit" | "reject" | "publish" | "close" | "archive", { from: JobStatus[]; to: JobStatus; action: string }> = {
  submit: { from: ["DRAFT"], to: "PENDING_APPROVAL", action: "job.submit" },
  reject: { from: ["PENDING_APPROVAL"], to: "DRAFT", action: "job.reject" },
  publish: { from: ["DRAFT", "PENDING_APPROVAL", "CLOSED"], to: "PUBLISHED", action: "job.publish" },
  close: { from: ["PUBLISHED"], to: "CLOSED", action: "job.close" },
  archive: { from: ["DRAFT", "PENDING_APPROVAL", "PUBLISHED", "CLOSED"], to: "ARCHIVED", action: "job.archive" },
};
export type JobMove = keyof typeof MOVES;
export const movesFor = (actor: Pick<Actor, "role">, status: JobStatus) => (Object.keys(MOVES) as JobMove[]).filter((m) => MOVES[m].from.includes(status) && can(actor, m === "submit" ? "jobs.edit" : "jobs.publish"));

export async function moveJob(actor: Actor, id: string, move: JobMove, version: number, note = "") {
  const m = MOVES[move] ?? fail("INVALID", "Unknown action.");
  if (move === "submit") await need(actor, "jobs.edit", "job", id);
  else if (!can(actor, "jobs.publish")) await deny(actor, m.action, "job", id);
  const reason = note.trim().slice(0, 1000);
  if (move === "reject" && !reason) fail("INVALID", "Say what needs to change.");
  return db.transaction(async (tx) => {
    const job = await lockJob(tx, actor, id, m.action, version);
    if (!m.from.includes(job.status)) fail("CONFLICT", `A ${job.status.toLowerCase().replace("_", " ")} job cannot do that.`);
    if (move === "submit" || move === "publish") readyToPublish(job.content);
    const now = new Date();
    const [next] = await tx
      .update(recJobs)
      .set({
        status: m.to, version: job.version + 1, updatedBy: actor.userId, updatedAt: now, reviewNote: move === "reject" ? reason : "",
        ...(move === "publish" ? { publishedAt: job.publishedAt ?? now, closedAt: null } : {}),
        ...(move === "close" ? { closedAt: now } : {}),
        ...(move === "archive" ? { archivedAt: now } : {}),
      })
      .where(eq(recJobs.id, id))
      .returning();
    if (move === "archive" || move === "close")
      await tx.update(recJobRevisions).set({ status: "REJECTED", reviewedBy: actor.userId, reviewedAt: now, reviewNote: `The job was ${m.to.toLowerCase()}.` }).where(and(eq(recJobRevisions.jobId, id), eq(recJobRevisions.status, "PENDING")));
    await audit(tx, actor, { action: m.action, resource: "job", resourceId: id, before: { status: job.status }, after: { status: next.status }, metadata: { ref: job.ref, ...(reason ? { note: reason } : {}) } });
    const href = `/miyodesk/jobs/${id}`;
    if (move === "submit") await notifyStaff(tx, ["ADMIN", "SUPERADMIN"], { title: `Approval needed: ${job.title}`, body: `${actor.name} submitted ${job.ref}.`, href });
    else if (job.managerId !== actor.userId) await notify(tx, [job.managerId], { title: `${job.title}: ${m.to === "DRAFT" ? "changes requested" : m.to.toLowerCase()}`, body: reason, href });
    return next;
  });
}

/** Approves or rejects a Manager's pending change to a published job. */
export async function decideRevision(actor: Actor, revisionId: string, approve: boolean, note = "") {
  if (!can(actor, "jobs.publish")) await deny(actor, "job.revision_decide", "job_revision", revisionId);
  const reason = note.trim().slice(0, 1000);
  if (!approve && !reason) fail("INVALID", "Say why the change is not going ahead.");
  return db.transaction(async (tx) => {
    const [ref] = await tx.select({ jobId: recJobRevisions.jobId }).from(recJobRevisions).where(eq(recJobRevisions.id, revisionId));
    if (!ref) return fail("NOT_FOUND", "We could not find that revision.");
    const job = await lockJob(tx, actor, ref.jobId, "job.revision_decide");
    const [rev] = await tx.select().from(recJobRevisions).where(eq(recJobRevisions.id, revisionId)).for("update");
    if (rev.status !== "PENDING") fail("CONFLICT", "This revision was already decided.");
    if (approve) {
      if (job.status !== "PUBLISHED") fail("CONFLICT", "The job is no longer published.");
      if (rev.baseVersion !== job.version) fail("CONFLICT", "The published job changed after this revision was written. Reject it and ask for a fresh one.");
      readyToPublish(rev.content);
      await tx.update(recJobs).set({ content: rev.content, version: job.version + 1, updatedBy: rev.createdBy, updatedAt: new Date() }).where(eq(recJobs.id, job.id));
    }
    await tx.update(recJobRevisions).set({ status: approve ? "APPROVED" : "REJECTED", reviewedBy: actor.userId, reviewedAt: new Date(), reviewNote: reason }).where(eq(recJobRevisions.id, revisionId));
    await audit(tx, actor, { action: approve ? "job.revision_approve" : "job.revision_reject", resource: "job", resourceId: job.id, ...(approve ? { before: job.content, after: rev.content } : {}), metadata: { ref: job.ref, revision: rev.number, author: rev.createdBy, ...(reason ? { note: reason } : {}) } });
    await notify(tx, [rev.createdBy], { title: `Revision ${approve ? "approved" : "rejected"}: ${job.title}`, body: reason, href: `/miyodesk/jobs/${job.id}` });
  });
}

export async function assignJob(actor: Actor, id: string, managerId: string | null) {
  if (!can(actor, "jobs.assign")) await deny(actor, "job.assign", "job", id);
  await db.transaction(async (tx) => {
    const job = await lockJob(tx, actor, id, "job.assign");
    if (job.managerId === managerId) return;
    if (managerId) await assertManager(tx, managerId);
    await tx.update(recJobAssignments).set({ endedAt: new Date() }).where(and(eq(recJobAssignments.jobId, id), isNull(recJobAssignments.endedAt)));
    if (managerId) await tx.insert(recJobAssignments).values({ jobId: id, managerId, assignedBy: actor.userId });
    await tx.update(recJobs).set({ managerId, updatedAt: new Date() }).where(eq(recJobs.id, id));
    await audit(tx, actor, { action: "job.assign", resource: "job", resourceId: id, before: { managerId: job.managerId }, after: { managerId }, metadata: { ref: job.ref } });
    await notify(tx, [managerId], { title: `Assigned to you: ${job.title}`, body: job.ref, href: `/miyodesk/jobs/${id}` });
  });
}

export async function duplicateJob(actor: Actor, id: string) {
  await need(actor, "jobs.create", "job", id);
  return db.transaction(async (tx) => {
    const src = await lockJob(tx, actor, id, "job.duplicate");
    if (src.requirementId) await requirementCompany(tx, actor, src.requirementId);
    const content = { ...src.content, title: `${src.content.title} (copy)`.slice(0, 160), deadline: "" };
    const job = await insertDraft(tx, actor, content, { managerId: src.managerId, requirementId: src.requirementId, companyId: src.companyId });
    await audit(tx, actor, { action: "job.create", resource: "job", resourceId: job.id, after: { ...snapshot(job), managerId: job.managerId }, metadata: { ref: job.ref, copiedFrom: src.ref } });
    return job;
  });
}

export const like = (q: string) => `%${q.trim().slice(0, 80).replace(/[\\%_]/g, "\\$&")}%`;

export type JobFilter = { q?: string; status?: string; sector?: string; managerId?: string; page?: number };

export async function listJobs(actor: Actor, f: JobFilter = {}) {
  await need(actor, "desk.view", "job");
  const where: (SQL | undefined)[] = [can(actor, "jobs.viewAll") ? (f.managerId ? eq(recJobs.managerId, f.managerId) : undefined) : eq(recJobs.managerId, actor.userId)];
  if (f.q?.trim()) where.push(or(ilike(recJobs.title, like(f.q)), ilike(recJobs.ref, like(f.q)), ilike(recJobs.location, like(f.q))));
  if (JOB_STATUSES.includes(f.status as JobStatus)) where.push(eq(recJobs.status, f.status as JobStatus));
  if (f.sector) where.push(eq(recJobs.sector, f.sector));
  const { page, offset } = paged(f.page);
  const cond = and(...where);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: recJobs.id, ref: recJobs.ref, title: recJobs.title, location: recJobs.location, sector: recJobs.sector, status: recJobs.status, deadline: recJobs.deadline, updatedAt: recJobs.updatedAt, publishedAt: recJobs.publishedAt, managerName: recUsers.name,
        applications: sql<number>`(select count(*)::int from ${recApplications} a where a.job_id = ${sql.raw('"rec_jobs"."id"')})`,
        pendingRevision: sql<boolean>`exists(select 1 from ${recJobRevisions} r where r.job_id = ${sql.raw('"rec_jobs"."id"')} and r.status = 'PENDING')`,
      })
      .from(recJobs).leftJoin(recUsers, eq(recUsers.id, recJobs.managerId)).where(cond).orderBy(desc(recJobs.updatedAt), asc(recJobs.id)).limit(PAGE_SIZE).offset(offset),
    db.select({ total: count() }).from(recJobs).where(cond),
  ]);
  return { rows, total, page };
}

export async function getJob(actor: Actor, id: string) {
  await need(actor, "desk.view", "job", id);
  const [job] = await db.select().from(recJobs).where(eq(recJobs.id, id));
  if (!job || !owns(actor, job)) return deny(actor, "job.view", "job", id, true);
  const revisions = await db.select({ id: recJobRevisions.id, number: recJobRevisions.number, status: recJobRevisions.status, content: recJobRevisions.content, baseVersion: recJobRevisions.baseVersion, createdAt: recJobRevisions.createdAt, reviewedAt: recJobRevisions.reviewedAt, reviewNote: recJobRevisions.reviewNote, author: recUsers.name }).from(recJobRevisions).leftJoin(recUsers, eq(recUsers.id, recJobRevisions.createdBy)).where(eq(recJobRevisions.jobId, id)).orderBy(desc(recJobRevisions.number)).limit(100);
  const people = await db.select({ id: recUsers.id, name: recUsers.name }).from(recUsers).where(inArray(recUsers.id, [job.managerId, job.createdBy, job.updatedBy].filter((x): x is string => Boolean(x))));
  const name = (uid: string | null) => people.find((p) => p.id === uid)?.name ?? null;
  return { job, revisions, managerName: name(job.managerId), createdByName: name(job.createdBy), updatedByName: name(job.updatedBy) };
}

const money = (n: number, c: string) => new Intl.NumberFormat(c === "INR" ? "en-IN" : "en-US", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);

/** What anyone may see. Hidden salary and company names never leave the server; internal notes are not read at all. */
export function toPublicJob(j: Pick<JobRow, "id" | "ref" | "slug" | "content" | "publishedAt">): PublicJob {
  const c = j.content;
  const body = parseBody(c.description);
  const range = (a: string | null, b: string | null, unit = "") => (a && b ? (a === b ? `${a}${unit}` : `${a} to ${b}${unit}`) : a ? `From ${a}${unit}` : b ? `Up to ${b}${unit}` : "");
  const experience = range(c.experienceMin?.toString() ?? null, c.experienceMax?.toString() ?? null, " years");
  const salary = c.showSalary ? range(c.salaryMin === null ? null : money(c.salaryMin, c.salaryCurrency), c.salaryMax === null ? null : money(c.salaryMax, c.salaryCurrency), " a year") : "";
  const types: Record<string, PublicJob["type"]> = { Permanent: "permanent", Contract: "contract", "Contract-to-hire": "contract-to-hire" };
  return {
    id: j.id, ref: j.ref, slug: j.slug, title: c.title, sector: c.sector as SectorSlug,
    location: c.location || "Location not stated", cities: citiesOf(`${c.location} ${c.workMode}`), type: types[c.employmentType] ?? "not-stated", level: deriveLevel(c.title),
    postedAt: j.publishedAt?.toISOString().slice(0, 10) ?? null, validThrough: c.deadline || null,
    summary: summaryOf(body) || c.title, body, responsibilities: c.responsibilities,
    requirements: [...c.requiredSkills, ...c.qualifications, ...c.preferredSkills.map((s) => `Nice to have: ${s}`)],
    isSample: false, derived: [],
    ...(c.department ? { department: c.department } : {}), ...(c.workMode ? { workMode: c.workMode } : {}), ...(experience ? { experience } : {}),
    facts: [c.showCompany ? c.companyName : "", c.employmentType, c.workMode, experience, salary, c.openings > 1 ? `${c.openings} openings` : "", c.deadline ? `Apply by ${new Date(`${c.deadline}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}` : ""].filter(Boolean),
  };
}

export async function publicJobs(): Promise<PublicJob[]> {
  const rows = await db.select({ id: recJobs.id, ref: recJobs.ref, slug: recJobs.slug, content: recJobs.content, publishedAt: recJobs.publishedAt }).from(recJobs).where(openNow());
  return sortNewest(rows.map(toPublicJob));
}

/** One-time import of jobs that are already public. Existing refs are left alone, so it can be run again safely. */
export async function importJobs(who: AuditSource, rows: PublicJob[], apply: boolean) {
  const created: string[] = [], skipped: string[] = [], duplicates: string[] = [], invalid: { ref: string; reason: string }[] = [];
  const have = new Set((await db.select({ ref: recJobs.ref }).from(recJobs)).map((r) => r.ref));
  const seen = new Set<string>();
  const ready: { row: PublicJob; content: JobContent }[] = [];
  for (const row of rows) {
    if (seen.has(row.ref)) { duplicates.push(row.ref); continue; }
    seen.add(row.ref);
    if (have.has(row.ref)) { skipped.push(row.ref); continue; }
    const text = row.body.map((b) => (b.kind === "ul" ? b.items.map((i) => `• ${i}`).join("\n") : b.kind === "h" ? `${b.text}:` : b.text)).join("\n\n");
    const type = { permanent: "Permanent", contract: "Contract", "contract-to-hire": "Contract-to-hire", "not-stated": "" }[row.type];
    const p = JobInput.safeParse({ title: row.title, description: text, location: row.location === "Location not stated" ? "" : row.location, sector: row.sector, employmentType: type, department: row.department ?? "" });
    if (!/^[A-Za-z0-9-]{2,40}$/.test(row.ref)) invalid.push({ ref: row.ref, reason: "The job ID is not usable." });
    else if (!p.success) invalid.push({ ref: row.ref, reason: p.error.issues[0].message });
    else ready.push({ row, content: p.data });
  }
  if (apply && ready.length)
    await db.transaction(async (tx) => {
      for (const { row, content } of ready) {
        const [job] = await tx.insert(recJobs).values({ ref: row.ref, slug: row.slug, status: "PUBLISHED", content, source: "sheet-import", publishedAt: row.postedAt ? new Date(`${row.postedAt}T00:00:00Z`) : new Date() }).onConflictDoNothing().returning();
        if (!job) { skipped.push(row.ref); continue; }
        await addRevision(tx, job.id, { status: "APPLIED", content, baseVersion: 1, createdBy: null });
        await audit(tx, who, { action: "job.import", resource: "job", resourceId: job.id, after: snapshot(job), metadata: { ref: job.ref } });
        created.push(row.ref);
      }
    });
  return { read: rows.length, valid: ready.length, created, skipped, duplicates, invalid, applied: apply };
}
