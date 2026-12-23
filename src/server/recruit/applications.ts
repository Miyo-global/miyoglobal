import { randomInt } from "node:crypto";
import { and, asc, count, desc, eq, ilike, inArray, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { nameError, phoneError } from "@/lib/apply-validation";
import { db } from "../db";
import { APPLICATION_STATUSES, recApplicationEvents, recApplications, recCandidates, recDocuments, recJobs, recShortlistItems, recUsers, type ApplicationStatus } from "../db/recruit-schema";
import { canSeeApplication } from "./applications-access";
import { audit } from "./audit";
import { can, deny, need, type Actor } from "./authz";
import { dropUnusedCv, storeDocument, type Upload } from "./documents";
import { fail } from "./errors";
import { isOpen, like } from "./jobs";
import { limit } from "./limits";
import { sendRecruitMail } from "./mail";
import { notify } from "./notify";
import { PAGE_SIZE, paged } from "./paging";

export const STATUS_LABEL: Record<ApplicationStatus, string> = { SUBMITTED: "Submitted", UNDER_REVIEW: "Under review", SHORTLISTED: "Shortlisted", INTERVIEW_SCHEDULED: "Interview scheduled", SELECTED: "Selected", REJECTED: "Not selected", WITHDRAWN: "Withdrawn" };
const FINAL: ApplicationStatus[] = ["SELECTED", "REJECTED", "WITHDRAWN"];
export const DESK_STATUSES = ["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW_SCHEDULED", "SELECTED", "REJECTED"] as const;

const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const newRef = () => `APP-${Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`;

const text = (max: number) => z.string().trim().max(max).default("");
const Input = z.object({ job: text(120), name: text(120), phone: text(40), location: text(120), note: text(2000), consent: z.literal("yes", "Tick the box to agree to how we use your details."), share: z.string().optional(), submissionKey: z.uuid("Reload the page and try again.") });

const uniqueViolation = (e: unknown): boolean => {
  for (let x = e as { code?: string; cause?: unknown } | undefined; x; x = x.cause as typeof x) if (x.code === "23505") return true;
  return false;
};

export type SubmitResult = { ref: string; id: string; jobTitle: string | null; repeated: boolean };

/** Saves an application (or a general CV) with its file, history and audit event in one transaction. The email is the verified one. */
export async function submitApplication(actor: Actor, raw: Record<string, unknown>, file: Upload | null): Promise<SubmitResult> {
  await need(actor, "candidate.self", "application");
  const p = Input.safeParse(raw);
  if (!p.success) return fail("INVALID", p.error.issues[0].message);
  const v = p.data;
  const bad = nameError(v.name) || phoneError(v.phone);
  if (bad) fail("INVALID", bad);

  const previous = async (): Promise<SubmitResult | null> => {
    const [a] = await db.select({ id: recApplications.id, ref: recApplications.ref, jobTitle: recJobs.title }).from(recApplications).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(and(eq(recApplications.candidateId, actor.userId), eq(recApplications.submissionKey, v.submissionKey)));
    return a ? { ...a, repeated: true } : null;
  };
  const again = await previous();
  if (again) return again;
  await limit("apply", actor.userId, 20, 3600);

  let done: SubmitResult;
  try {
    done = await db.transaction(async (tx) => {
      let job: { id: string; title: string | null } | null = null;
      if (v.job) {
        // Shared lock: the job cannot close between this check and the insert.
        const [j] = await tx.select().from(recJobs).where(or(eq(recJobs.ref, v.job), eq(recJobs.id, v.job))).for("share");
        if (!j || !isOpen(j)) return fail("GONE", "This role is no longer open.");
        const [dup] = await tx.select({ ref: recApplications.ref }).from(recApplications).where(and(eq(recApplications.candidateId, actor.userId), eq(recApplications.jobId, j.id)));
        if (dup) fail("CONFLICT", `You already applied for this role. Your reference is ${dup.ref}.`);
        job = j;
      }
      const [profile] = await tx.select().from(recCandidates).where(eq(recCandidates.userId, actor.userId)).for("update");
      const documentId = file ? (await storeDocument(tx, actor, "cv", file)).id : profile?.cvId;
      if (!documentId) return fail("INVALID", "Attach your CV.");
      const now = new Date();
      const [app] = await tx
        .insert(recApplications)
        .values({ ref: newRef(), candidateId: actor.userId, jobId: job?.id ?? null, documentId, submissionKey: v.submissionKey, fullName: v.name, email: actor.email, phone: v.phone, location: v.location, note: v.note, consentAt: now, shareConsentAt: v.share === "yes" && job ? now : null })
        .returning();
      await tx.insert(recApplicationEvents).values({ applicationId: app.id, toStatus: "SUBMITTED", actorId: actor.userId });
      await tx.insert(recCandidates).values({ userId: actor.userId, fullName: v.name, phone: v.phone, location: v.location, cvId: documentId }).onConflictDoUpdate({
        target: recCandidates.userId,
        set: { fullName: profile?.fullName || v.name, phone: profile?.phone || v.phone, location: profile?.location || v.location, cvId: documentId, updatedAt: now },
      });
      if (profile?.cvId && profile.cvId !== documentId) await dropUnusedCv(tx, profile.cvId);
      if (!profile?.fullName) await tx.update(recUsers).set({ name: v.name }).where(eq(recUsers.id, actor.userId));
      await audit(tx, actor, { action: "application.submit", resource: "application", resourceId: app.id, metadata: { ref: app.ref, jobId: job?.id ?? null, shareConsent: Boolean(app.shareConsentAt) } });
      return { ref: app.ref, id: app.id, jobTitle: job?.title ?? null, repeated: false };
    });
  } catch (e) {
    if (!uniqueViolation(e)) throw e;
    // Two copies of the same request raced: the other one saved it.
    return (await previous()) ?? fail("CONFLICT", "You already applied for this role.");
  }
  const what = done.jobTitle ? `your application for ${done.jobTitle}` : "your CV";
  await sendRecruitMail(actor.email, `We received ${what}`, { preheader: `Reference ${done.ref}`, heading: "Application received", paragraphs: [`We received ${what}. You can follow its progress in your dashboard.`], facts: [["Reference", done.ref]] }, `We received ${what}.\n\nReference: ${done.ref}`);
  return done;
}

export async function myApplications(actor: Actor) {
  await need(actor, "candidate.self", "application");
  return db.select({ id: recApplications.id, ref: recApplications.ref, status: recApplications.status, createdAt: recApplications.createdAt, updatedAt: recApplications.updatedAt, jobTitle: recJobs.title, jobRef: recJobs.ref, location: recJobs.location }).from(recApplications).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(eq(recApplications.candidateId, actor.userId)).orderBy(desc(recApplications.createdAt));
}

/** The candidate's own view: statuses and dates only. Recruiter notes are never selected. */
export async function myApplication(actor: Actor, id: string) {
  await need(actor, "candidate.self", "application", id);
  const [app] = await db.select({ id: recApplications.id, ref: recApplications.ref, status: recApplications.status, createdAt: recApplications.createdAt, note: recApplications.note, phone: recApplications.phone, location: recApplications.location, fullName: recApplications.fullName, email: recApplications.email, shareConsentAt: recApplications.shareConsentAt, documentId: recApplications.documentId, fileName: recDocuments.fileName, candidateId: recApplications.candidateId, jobId: recApplications.jobId, jobTitle: recJobs.title, jobRef: recJobs.ref, jobLocation: recJobs.location }).from(recApplications).innerJoin(recDocuments, eq(recDocuments.id, recApplications.documentId)).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(eq(recApplications.id, id));
  if (!app || app.candidateId !== actor.userId) return deny(actor, "application.view", "application", id, true);
  const history = await db.select({ id: recApplicationEvents.id, status: recApplicationEvents.toStatus, at: recApplicationEvents.createdAt }).from(recApplicationEvents).where(eq(recApplicationEvents.applicationId, id)).orderBy(asc(recApplicationEvents.createdAt));
  return { app, history };
}

export async function withdrawApplication(actor: Actor, id: string) {
  await need(actor, "candidate.self", "application", id);
  await db.transaction(async (tx) => {
    const [app] = await tx.select().from(recApplications).where(eq(recApplications.id, id)).for("update");
    if (!app || app.candidateId !== actor.userId) return deny(actor, "application.withdraw", "application", id, true);
    if (FINAL.includes(app.status)) fail("CONFLICT", "This application is already closed.");
    await tx.update(recApplications).set({ status: "WITHDRAWN", updatedAt: new Date() }).where(eq(recApplications.id, id));
    await tx.insert(recApplicationEvents).values({ applicationId: id, fromStatus: app.status, toStatus: "WITHDRAWN", actorId: actor.userId });
    await tx.update(recShortlistItems).set({ withdrawnAt: new Date() }).where(and(eq(recShortlistItems.applicationId, id), isNull(recShortlistItems.withdrawnAt)));
    await audit(tx, actor, { action: "application.status_change", resource: "application", resourceId: id, before: { status: app.status }, after: { status: "WITHDRAWN" }, metadata: { ref: app.ref } });
    if (app.jobId) {
      const [j] = await tx.select({ managerId: recJobs.managerId }).from(recJobs).where(eq(recJobs.id, app.jobId));
      await notify(tx, [j?.managerId], { title: "An application was withdrawn", body: app.ref, href: `/miyodesk/applications/${id}` });
    }
  });
}

/** Lets MIYO show this application to the hiring company, or takes that back. Taking it back hides it from the company at once. */
export async function setShareConsent(actor: Actor, id: string, on: boolean) {
  await need(actor, "candidate.self", "application", id);
  await db.transaction(async (tx) => {
    const [app] = await tx.select().from(recApplications).where(eq(recApplications.id, id)).for("update");
    if (!app || app.candidateId !== actor.userId) return deny(actor, "application.share_consent", "application", id, true);
    if (Boolean(app.shareConsentAt) === on) return;
    await tx.update(recApplications).set({ shareConsentAt: on ? new Date() : null, updatedAt: new Date() }).where(eq(recApplications.id, id));
    if (!on) await tx.update(recShortlistItems).set({ withdrawnAt: new Date() }).where(and(eq(recShortlistItems.applicationId, id), isNull(recShortlistItems.withdrawnAt)));
    await audit(tx, actor, { action: "application.share_consent", resource: "application", resourceId: id, before: { shareConsent: !on }, after: { shareConsent: on } });
  });
}

/* ---- MIYO Desk ---- */

/** Applications this person may see: all for Admins, only those on assigned jobs for a Manager. */
const scope = (actor: Actor): SQL | undefined => (can(actor, "applications.viewAll") ? undefined : eq(recJobs.managerId, actor.userId));

export type ApplicationFilter = { q?: string; status?: string; jobId?: string; page?: number };

function filterSql(actor: Actor, f: ApplicationFilter) {
  const where: (SQL | undefined)[] = [scope(actor)];
  if (f.q?.trim()) where.push(or(ilike(recApplications.fullName, like(f.q)), ilike(recApplications.email, like(f.q)), ilike(recApplications.ref, like(f.q)), ilike(recJobs.title, like(f.q))));
  if (APPLICATION_STATUSES.includes(f.status as ApplicationStatus)) where.push(eq(recApplications.status, f.status as ApplicationStatus));
  if (f.jobId) where.push(f.jobId === "general" ? isNull(recApplications.jobId) : eq(recApplications.jobId, f.jobId));
  return and(...where);
}

const deskColumns = { id: recApplications.id, ref: recApplications.ref, fullName: recApplications.fullName, email: recApplications.email, phone: recApplications.phone, location: recApplications.location, status: recApplications.status, createdAt: recApplications.createdAt, jobId: recJobs.id, jobTitle: recJobs.title, jobRef: recJobs.ref };

export async function listApplications(actor: Actor, f: ApplicationFilter = {}) {
  await need(actor, "applications.manage", "application");
  const cond = filterSql(actor, f);
  const { page, offset } = paged(f.page);
  const base = () => db.select(deskColumns).from(recApplications).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(cond);
  const [rows, [{ total }]] = await Promise.all([base().orderBy(desc(recApplications.createdAt), asc(recApplications.id)).limit(PAGE_SIZE).offset(offset), db.select({ total: count() }).from(recApplications).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(cond)]);
  return { rows, total, page };
}

export async function getApplication(actor: Actor, id: string) {
  await need(actor, "applications.manage", "application", id);
  const [row] = await db.select({ app: recApplications, jobTitle: recJobs.title, jobRef: recJobs.ref, requirementId: recJobs.requirementId, fileName: recDocuments.fileName, profile: recCandidates }).from(recApplications).innerJoin(recDocuments, eq(recDocuments.id, recApplications.documentId)).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).leftJoin(recCandidates, eq(recCandidates.userId, recApplications.candidateId)).where(eq(recApplications.id, id));
  if (!row || !(await canSeeApplication(actor, row.app))) return deny(actor, "application.view", "application", id, true);
  const [history, shares] = await Promise.all([
    db.select({ id: recApplicationEvents.id, from: recApplicationEvents.fromStatus, to: recApplicationEvents.toStatus, note: recApplicationEvents.internalNote, at: recApplicationEvents.createdAt, actor: recUsers.name }).from(recApplicationEvents).leftJoin(recUsers, eq(recUsers.id, recApplicationEvents.actorId)).where(eq(recApplicationEvents.applicationId, id)).orderBy(desc(recApplicationEvents.createdAt)),
    db.select({ id: recShortlistItems.id, requirementId: recShortlistItems.requirementId, withdrawnAt: recShortlistItems.withdrawnAt }).from(recShortlistItems).where(eq(recShortlistItems.applicationId, id)),
  ]);
  return { ...row, history, shares };
}

/** `from` is the status the person was looking at, so two recruiters cannot silently overwrite each other. */
export async function setApplicationStatus(actor: Actor, id: string, from: string, to: string, note = "") {
  await need(actor, "applications.manage", "application", id);
  const next = z.enum(DESK_STATUSES).safeParse(to);
  if (!next.success) return fail("INVALID", "Pick a status.");
  await db.transaction(async (tx) => {
    const [app] = await tx.select().from(recApplications).where(eq(recApplications.id, id)).for("update");
    if (!app || !(await canSeeApplication(actor, app, tx))) return deny(actor, "application.status_change", "application", id, true);
    if (app.status !== from) fail("CONFLICT", `This application is now "${STATUS_LABEL[app.status]}". Reload before changing it.`);
    if (app.status === "WITHDRAWN") fail("CONFLICT", "The candidate withdrew this application.");
    const internalNote = note.trim().slice(0, 2000);
    if (app.status === next.data && !internalNote) return;
    await tx.update(recApplications).set({ status: next.data, updatedAt: new Date() }).where(eq(recApplications.id, id));
    await tx.insert(recApplicationEvents).values({ applicationId: id, fromStatus: app.status, toStatus: next.data, internalNote, actorId: actor.userId });
    await audit(tx, actor, { action: app.status === next.data ? "application.note" : "application.status_change", resource: "application", resourceId: id, before: { status: app.status }, after: { status: next.data }, metadata: { ref: app.ref, noteAdded: Boolean(internalNote) } });
    if (app.status !== next.data) await notify(tx, [app.candidateId], { title: `Application ${app.ref}: ${STATUS_LABEL[next.data]}`, href: `/candidate/applications/${id}` });
  });
}

const cell = (v: unknown) => {
  const s = v instanceof Date ? v.toISOString() : String(v ?? "");
  // A leading = + - @ would run as a formula in a spreadsheet.
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const EXPORT_MAX = 5000;

export async function exportApplications(actor: Actor, f: ApplicationFilter = {}): Promise<string> {
  await need(actor, "applications.export", "application");
  const rows = await db.select(deskColumns).from(recApplications).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(filterSql(actor, f)).orderBy(desc(recApplications.createdAt)).limit(EXPORT_MAX);
  await audit(db, actor, { action: "application.export", resource: "application", metadata: { rows: rows.length, filter: { status: f.status, jobId: f.jobId, search: Boolean(f.q) } } });
  const head = ["Reference", "Name", "Email", "Phone", "Location", "Status", "Applied (UTC)", "Job ID", "Job"];
  return [head.map(cell).join(","), ...rows.map((r) => [r.ref, r.fullName, r.email, r.phone, r.location, STATUS_LABEL[r.status], r.createdAt, r.jobRef ?? "", r.jobTitle ?? "General CV"].map(cell).join(","))].join("\r\n");
}

/** People behind the applications this person may see. A Manager never gets the full candidate list. */
export async function listCandidates(actor: Actor, f: { q?: string; page?: number } = {}) {
  await need(actor, "applications.manage", "candidate");
  const { page, offset } = paged(f.page);
  const visible = can(actor, "applications.viewAll")
    ? undefined
    : inArray(recCandidates.userId, db.select({ id: recApplications.candidateId }).from(recApplications).innerJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(eq(recJobs.managerId, actor.userId)));
  const cond = and(visible, isNotNull(recUsers.accountType), f.q?.trim() ? or(ilike(recCandidates.fullName, like(f.q)), ilike(recUsers.email, like(f.q)), ilike(recCandidates.location, like(f.q)), ilike(sql`${recCandidates.skills}::text`, like(f.q))) : undefined);
  const [rows, [{ total }]] = await Promise.all([
    db.select({ id: recCandidates.userId, fullName: recCandidates.fullName, email: recUsers.email, location: recCandidates.location, headline: recCandidates.headline, skills: recCandidates.skills, experienceYears: recCandidates.experienceYears, updatedAt: recCandidates.updatedAt }).from(recCandidates).innerJoin(recUsers, eq(recUsers.id, recCandidates.userId)).where(cond).orderBy(desc(recCandidates.updatedAt), asc(recCandidates.userId)).limit(PAGE_SIZE).offset(offset),
    db.select({ total: count() }).from(recCandidates).innerJoin(recUsers, eq(recUsers.id, recCandidates.userId)).where(cond),
  ]);
  return { rows, total, page };
}

/* ---- Candidate profile ---- */

const Profile = z.object({
  fullName: z.string().trim().max(120), phone: text(40), location: text(120), headline: text(160), experience: text(5000),
  experienceYears: z.number().min(0).max(60).nullable().default(null),
  skills: z.array(z.string().trim().min(1).max(60)).max(50).default([]),
});

export async function getProfile(actor: Actor) {
  await need(actor, "candidate.self", "candidate");
  const [row] = await db.select({ profile: recCandidates, cvName: recDocuments.fileName, cvAt: recDocuments.createdAt }).from(recCandidates).leftJoin(recDocuments, eq(recDocuments.id, recCandidates.cvId)).where(eq(recCandidates.userId, actor.userId));
  return row ?? fail("NOT_FOUND", "We could not find your profile.");
}

export async function saveProfile(actor: Actor, raw: unknown) {
  await need(actor, "candidate.self", "candidate");
  const p = Profile.safeParse(raw);
  if (!p.success) return fail("INVALID", p.error.issues[0].message);
  const bad = nameError(p.data.fullName) || phoneError(p.data.phone);
  if (bad) fail("INVALID", bad);
  const data = { ...p.data, skills: [...new Set(p.data.skills)] };
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(recCandidates).where(eq(recCandidates.userId, actor.userId)).for("update");
    await tx.update(recCandidates).set({ ...data, updatedAt: new Date() }).where(eq(recCandidates.userId, actor.userId));
    await tx.update(recUsers).set({ name: data.fullName }).where(eq(recUsers.id, actor.userId));
    const old = Object.fromEntries(Object.keys(data).map((k) => [k, before?.[k as keyof typeof before]]));
    await audit(tx, actor, { action: "candidate.profile_update", resource: "candidate", resourceId: actor.userId, before: old, after: data, namesOnly: true });
  });
}

/** Changes the CV used next time. Files already sent with an application stay with that application. */
export async function saveCv(actor: Actor, file: Upload | null) {
  await need(actor, "candidate.self", "candidate");
  if (!file) return fail("INVALID", "Choose a CV first.");
  await limit("cv", actor.userId, 20, 3600);
  await db.transaction(async (tx) => {
    const [old] = await tx.select({ cvId: recCandidates.cvId }).from(recCandidates).where(eq(recCandidates.userId, actor.userId)).for("update");
    const doc = await storeDocument(tx, actor, "cv", file);
    await tx.update(recCandidates).set({ cvId: doc.id, updatedAt: new Date() }).where(eq(recCandidates.userId, actor.userId));
    if (old?.cvId) await dropUnusedCv(tx, old.cvId);
  });
}

export async function removeCv(actor: Actor) {
  await need(actor, "candidate.self", "candidate");
  await db.transaction(async (tx) => {
    const [p] = await tx.select({ cvId: recCandidates.cvId }).from(recCandidates).where(eq(recCandidates.userId, actor.userId)).for("update");
    if (!p?.cvId) return;
    await tx.update(recCandidates).set({ cvId: null, updatedAt: new Date() }).where(eq(recCandidates.userId, actor.userId));
    const deleted = await dropUnusedCv(tx, p.cvId);
    await audit(tx, actor, { action: "candidate.cv_remove", resource: "document", resourceId: p.cvId, metadata: { keptWithApplication: !deleted } });
  });
}
