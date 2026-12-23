import { and, asc, count, desc, eq, ilike, inArray, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { COMPANY_STATUSES, recApplications, recCompanies, recCompanyMembers, recDocuments, recJobs, recRequirements, recShortlistFeedback, recShortlistItems, recUsers, recVerificationCases, REQUIREMENT_STATUSES, type CompanyStatus, type RequirementContent, type RequirementStatus } from "../db/recruit-schema";
import { audit } from "./audit";
import { can, deny, need, needCompany, type Actor } from "./authz";
import { storeDocument, type Upload } from "./documents";
import { fail } from "./errors";
import { emailDomain, isFreeMail } from "./identity";
import { EMPLOYMENT_TYPES, like, WORK_MODES } from "./jobs";
import { limit } from "./limits";
import { notify, notifyStaff } from "./notify";
import { PAGE_SIZE, paged } from "./paging";

export const COUNTRIES = { IN: "India", AE: "United Arab Emirates", OTHER: "Other" } as const;
export const SIZE_BANDS = ["1-10", "11-50", "51-200", "201-1000", "1001+"] as const;
export const REGISTRATION_TYPES = ["GSTIN", "CIN", "LLPIN", "Udyam", "Trade licence", "Other"] as const;

const text = (max: number) => z.string().trim().max(max).default("");
const site = text(200).refine((s) => s === "" || /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(s), "Enter the website as https://example.com.");
const CompanyInput = z.object({ legalName: z.string().trim().min(2, "Enter the registered name.").max(160), displayName: z.string().trim().min(2, "Enter the name people know.").max(120), website: site, country: z.enum(["IN", "AE", "OTHER"], "Pick a country."), city: text(80), sizeBand: z.union([z.enum(SIZE_BANDS), z.literal("")]).default(""), about: text(2000) });
const parse = <T>(schema: z.ZodType<T>, raw: unknown): T => {
  const r = schema.safeParse(raw);
  return r.success ? r.data : fail("INVALID", r.error.issues[0].message);
};

/** Where a company user stands: no company yet, waiting on a request, or in. */
export async function companyState(actor: Actor) {
  await need(actor, "company.self", "company");
  const [m] = await db.select({ status: recCompanyMembers.status, name: recCompanies.displayName }).from(recCompanyMembers).innerJoin(recCompanies, eq(recCompanies.id, recCompanyMembers.companyId)).where(eq(recCompanyMembers.userId, actor.userId));
  if (m) return { state: m.status, companyName: m.name } as const;
  const [match] = await db.select({ name: recCompanies.displayName }).from(recCompanies).where(eq(recCompanies.domain, emailDomain(actor.email)));
  return { state: match ? "CAN_REQUEST" : "NEW", companyName: match?.name ?? null } as const;
}

export async function registerCompany(actor: Actor, raw: unknown, title = "") {
  await need(actor, "company.self", "company");
  const v = parse(CompanyInput, raw);
  const domain = emailDomain(actor.email);
  if (isFreeMail(actor.email)) fail("INVALID", "Company accounts need a work email.");
  return db.transaction(async (tx) => {
    const [mine] = await tx.select({ id: recCompanyMembers.id }).from(recCompanyMembers).where(eq(recCompanyMembers.userId, actor.userId));
    if (mine) fail("CONFLICT", "Your account is already linked to a company.");
    const [c] = await tx.insert(recCompanies).values({ ...v, domain, createdBy: actor.userId }).onConflictDoNothing({ target: recCompanies.domain }).returning();
    if (!c) return fail("CONFLICT", "A company already uses your email domain. Ask to join it instead.");
    await tx.insert(recCompanyMembers).values({ companyId: c.id, userId: actor.userId, role: "OWNER", status: "ACTIVE", title: title.trim().slice(0, 120) });
    await audit(tx, actor, { action: "company.create", resource: "company", resourceId: c.id, after: { ...v, domain } });
    return c;
  });
}

/** A matching domain only lets someone ask. An owner or an Admin decides. */
export async function requestToJoin(actor: Actor, title = "") {
  await need(actor, "company.self", "company");
  await limit("join", actor.userId, 5, 86_400);
  if (isFreeMail(actor.email)) fail("INVALID", "Company accounts need a work email.");
  await db.transaction(async (tx) => {
    const [c] = await tx.select().from(recCompanies).where(eq(recCompanies.domain, emailDomain(actor.email)));
    if (!c) return fail("NOT_FOUND", "No company uses your email domain yet.");
    const [row] = await tx.insert(recCompanyMembers).values({ companyId: c.id, userId: actor.userId, role: "MEMBER", status: "REQUESTED", title: title.trim().slice(0, 120) }).onConflictDoNothing({ target: recCompanyMembers.userId }).returning();
    if (!row) fail("CONFLICT", "You already asked to join a company.");
    await audit(tx, actor, { action: "company.join_request", resource: "company", resourceId: c.id });
    const owners = await tx.select({ id: recCompanyMembers.userId }).from(recCompanyMembers).where(and(eq(recCompanyMembers.companyId, c.id), eq(recCompanyMembers.role, "OWNER"), eq(recCompanyMembers.status, "ACTIVE")));
    await notify(tx, owners.map((o) => o.id), { title: `${actor.email} asked to join ${c.displayName}`, body: "Approve or decline the request in Company profile.", href: "/company/profile" });
  });
}

export async function decideMember(actor: Actor, memberId: string, decision: "ACTIVE" | "DECLINED" | "REMOVED") {
  await db.transaction(async (tx) => {
    const [m] = await tx.select().from(recCompanyMembers).where(eq(recCompanyMembers.id, memberId)).for("update");
    const owner = m && actor.role === "COMPANY" && actor.company?.id === m.companyId && actor.company.memberRole === "OWNER";
    if (!m || !(owner || can(actor, "companies.review"))) return deny(actor, "company.member_decide", "company_member", memberId, true);
    if (m.userId === actor.userId || m.role === "OWNER") fail("CONFLICT", "An owner's access cannot be changed here.");
    const legal = decision === "REMOVED" ? m.status === "ACTIVE" : decision === "ACTIVE" || decision === "DECLINED" ? m.status !== "ACTIVE" && !(decision === "DECLINED" && m.status !== "REQUESTED") : false;
    if (!legal) fail("CONFLICT", "That request was already decided.");
    await tx.update(recCompanyMembers).set({ status: decision, decidedBy: actor.userId, decidedAt: new Date() }).where(eq(recCompanyMembers.id, memberId));
    await audit(tx, actor, { action: "company.member_decide", resource: "company", resourceId: m.companyId, before: { status: m.status }, after: { status: decision }, metadata: { memberUserId: m.userId } });
    await notify(tx, [m.userId], { title: decision === "ACTIVE" ? "You can now use your company workspace" : "Your company access was not approved", href: "/company/dashboard" });
  });
}

export async function myCompany(actor: Actor) {
  const { id, memberRole } = await needCompany(actor);
  const [[company], members, cases] = await Promise.all([
    db.select().from(recCompanies).where(eq(recCompanies.id, id)),
    db.select({ id: recCompanyMembers.id, name: recUsers.name, email: recUsers.email, role: recCompanyMembers.role, status: recCompanyMembers.status, title: recCompanyMembers.title }).from(recCompanyMembers).innerJoin(recUsers, eq(recUsers.id, recCompanyMembers.userId)).where(and(eq(recCompanyMembers.companyId, id), inArray(recCompanyMembers.status, ["ACTIVE", "REQUESTED"]))).orderBy(asc(recCompanyMembers.createdAt)),
    db.select({ id: recVerificationCases.id, status: recVerificationCases.status, registrationType: recVerificationCases.registrationType, registrationNumber: recVerificationCases.registrationNumber, note: recVerificationCases.note, decisionNote: recVerificationCases.decisionNote, createdAt: recVerificationCases.createdAt, decidedAt: recVerificationCases.decidedAt }).from(recVerificationCases).where(eq(recVerificationCases.companyId, id)).orderBy(desc(recVerificationCases.createdAt)),
  ]);
  return { company, memberRole, members, cases };
}

export async function updateCompany(actor: Actor, version: number, raw: unknown) {
  const { id, memberRole } = await needCompany(actor);
  if (memberRole !== "OWNER") await deny(actor, "company.update", "company", id);
  const v = parse(CompanyInput, raw);
  await db.transaction(async (tx) => {
    const [c] = await tx.select().from(recCompanies).where(eq(recCompanies.id, id)).for("update");
    if (c.version !== version) fail("CONFLICT", "Someone else changed this profile. Reload and try again.");
    if (v.legalName !== c.legalName && (c.status === "VERIFIED" || c.status === "PENDING")) fail("CONFLICT", "The registered name was used for verification. Contact MIYO to change it.");
    await tx.update(recCompanies).set({ ...v, version: c.version + 1, updatedAt: new Date() }).where(eq(recCompanies.id, id));
    await audit(tx, actor, { action: "company.update", resource: "company", resourceId: id, before: Object.fromEntries(Object.keys(v).map((k) => [k, c[k as keyof typeof v]])), after: v });
  });
}

/* ---- Verification ---- */

const VerifyInput = z.object({ registrationType: z.enum(REGISTRATION_TYPES, "Pick a registration type."), registrationNumber: z.string().trim().min(4, "Enter the registration number.").max(60), note: text(1000) });

export async function submitVerification(actor: Actor, raw: unknown, files: Upload[]) {
  const { id, memberRole } = await needCompany(actor);
  if (memberRole !== "OWNER") await deny(actor, "company.verification_submit", "company", id);
  const v = parse(VerifyInput, raw);
  if (!files.length || files.length > 3) fail("INVALID", "Attach one to three documents.");
  await limit("verification", id, 10, 86_400);
  await db.transaction(async (tx) => {
    const [c] = await tx.select().from(recCompanies).where(eq(recCompanies.id, id)).for("update");
    if (c.status === "VERIFIED") fail("CONFLICT", "Your company is already verified.");
    if (c.status === "PENDING") fail("CONFLICT", "Your documents are already with a reviewer.");
    const documentIds: string[] = [];
    for (const f of files) documentIds.push((await storeDocument(tx, actor, "company", f)).id);
    const [row] = await tx.insert(recVerificationCases).values({ companyId: id, ...v, documentIds, submittedBy: actor.userId }).returning({ id: recVerificationCases.id });
    await tx.update(recCompanies).set({ status: "PENDING", updatedAt: new Date() }).where(eq(recCompanies.id, id));
    await audit(tx, actor, { action: "company.verification_submit", resource: "company", resourceId: id, before: { status: c.status }, after: { status: "PENDING" }, metadata: { caseId: row.id, documents: documentIds.length } });
    await notifyStaff(tx, ["ADMIN", "SUPERADMIN"], { title: `Verify company: ${c.displayName}`, href: `/miyodesk/companies/${id}` });
  });
}

export async function decideVerification(actor: Actor, caseId: string, approve: boolean, note = "") {
  await need(actor, "companies.review", "company_verification", caseId);
  const decisionNote = note.trim().slice(0, 1000);
  if (!approve && !decisionNote) fail("INVALID", "Tell the company what to fix.");
  await db.transaction(async (tx) => {
    const [vc] = await tx.select().from(recVerificationCases).where(eq(recVerificationCases.id, caseId)).for("update");
    if (!vc) return fail("NOT_FOUND", "We could not find that request.");
    if (vc.status !== "SUBMITTED") fail("CONFLICT", "This request was already decided.");
    const status = approve ? "VERIFIED" : "REJECTED";
    await tx.update(recVerificationCases).set({ status: approve ? "APPROVED" : "REJECTED", decidedBy: actor.userId, decidedAt: new Date(), decisionNote }).where(eq(recVerificationCases.id, caseId));
    await tx.update(recCompanies).set({ status, updatedAt: new Date() }).where(eq(recCompanies.id, vc.companyId));
    await audit(tx, actor, { action: approve ? "company.verification_approve" : "company.verification_reject", resource: "company", resourceId: vc.companyId, before: { status: "PENDING" }, after: { status }, metadata: { caseId, ...(decisionNote ? { note: decisionNote } : {}) } });
    await notify(tx, [vc.submittedBy], { title: approve ? "Your company is verified" : "Verification needs another look", body: decisionNote, href: "/company/verification" });
  });
}

export async function listCompanies(actor: Actor, f: { q?: string; status?: string; page?: number } = {}) {
  await need(actor, "companies.review", "company");
  const { page, offset } = paged(f.page);
  const cond = and(f.q?.trim() ? or(ilike(recCompanies.displayName, like(f.q)), ilike(recCompanies.legalName, like(f.q)), ilike(recCompanies.domain, like(f.q))) : undefined, COMPANY_STATUSES.includes(f.status as CompanyStatus) ? eq(recCompanies.status, f.status as CompanyStatus) : undefined);
  const [rows, [{ total }]] = await Promise.all([db.select().from(recCompanies).where(cond).orderBy(desc(recCompanies.updatedAt), asc(recCompanies.id)).limit(PAGE_SIZE).offset(offset), db.select({ total: count() }).from(recCompanies).where(cond)]);
  return { rows, total, page };
}

export async function getCompany(actor: Actor, id: string) {
  await need(actor, "companies.review", "company", id);
  const [company] = await db.select().from(recCompanies).where(eq(recCompanies.id, id));
  if (!company) return fail("NOT_FOUND", "We could not find that company.");
  const [members, cases, documents, requirements] = await Promise.all([
    db.select({ id: recCompanyMembers.id, name: recUsers.name, email: recUsers.email, role: recCompanyMembers.role, status: recCompanyMembers.status, title: recCompanyMembers.title }).from(recCompanyMembers).innerJoin(recUsers, eq(recUsers.id, recCompanyMembers.userId)).where(eq(recCompanyMembers.companyId, id)),
    db.select().from(recVerificationCases).where(eq(recVerificationCases.companyId, id)).orderBy(desc(recVerificationCases.createdAt)),
    db.select({ id: recDocuments.id, fileName: recDocuments.fileName, size: recDocuments.size }).from(recDocuments).where(eq(recDocuments.companyId, id)),
    db.select({ id: recRequirements.id, status: recRequirements.status, content: recRequirements.content }).from(recRequirements).where(and(eq(recRequirements.companyId, id), sql`${recRequirements.status} <> 'DRAFT'`)).orderBy(desc(recRequirements.updatedAt)),
  ]);
  return { company, members, cases, documents, requirements };
}

/* ---- Hiring requirements ---- */

const lines = z.array(z.string().trim().min(1).max(200)).max(30).default([]);
const RequirementInput: z.ZodType<RequirementContent, unknown> = z.object({
  title: z.string().trim().min(3, "Give the role a title.").max(160), openings: z.number().int().min(1, "Openings must be at least 1.").max(5000), location: text(160),
  workMode: z.union([z.enum(WORK_MODES), z.literal("")]).default(""), employmentType: z.union([z.enum(EMPLOYMENT_TYPES), z.literal("")]).default(""),
  experience: text(120), mustHave: lines, niceToHave: lines, budget: text(160), startBy: text(80), description: text(10_000),
});
const EDITABLE: RequirementStatus[] = ["DRAFT", "CHANGES_REQUESTED"];

export async function saveRequirement(actor: Actor, id: string | null, version: number, raw: unknown) {
  const company = await needCompany(actor);
  const content = parse(RequirementInput, raw);
  return db.transaction(async (tx) => {
    if (!id) {
      const [r] = await tx.insert(recRequirements).values({ companyId: company.id, content, createdBy: actor.userId }).returning();
      await audit(tx, actor, { action: "requirement.create", resource: "requirement", resourceId: r.id, after: content });
      return r;
    }
    const [r] = await tx.select().from(recRequirements).where(eq(recRequirements.id, id)).for("update");
    if (!r || r.companyId !== company.id) return deny(actor, "requirement.update", "requirement", id, true);
    if (!EDITABLE.includes(r.status)) fail("CONFLICT", "MIYO Desk is working on this brief, so it cannot be edited now.");
    if (r.version !== version) fail("CONFLICT", "Someone else changed this brief. Reload and try again.");
    const [next] = await tx.update(recRequirements).set({ content, version: r.version + 1, updatedAt: new Date() }).where(eq(recRequirements.id, id)).returning();
    await audit(tx, actor, { action: "requirement.update", resource: "requirement", resourceId: id, before: r.content, after: content });
    return next;
  });
}

/** Sends the brief to MIYO Desk. It is a request: nothing reaches the public site from here. */
export async function submitRequirement(actor: Actor, id: string) {
  const company = await needCompany(actor);
  await db.transaction(async (tx) => {
    const [r] = await tx.select().from(recRequirements).where(eq(recRequirements.id, id)).for("update");
    if (!r || r.companyId !== company.id) return deny(actor, "requirement.submit", "requirement", id, true);
    if (!EDITABLE.includes(r.status)) fail("CONFLICT", "This brief was already sent.");
    const [c] = await tx.select().from(recCompanies).where(eq(recCompanies.id, company.id));
    if (c.status !== "VERIFIED") fail("CONFLICT", "Your company must be verified before you can send a brief. Your draft is saved.");
    if (r.content.description.length < 40 || !r.content.location) fail("INVALID", "Add a location and a fuller description before sending.");
    await tx.update(recRequirements).set({ status: "SUBMITTED", submittedAt: new Date(), version: r.version + 1, updatedAt: new Date() }).where(eq(recRequirements.id, id));
    await audit(tx, actor, { action: "requirement.submit", resource: "requirement", resourceId: id, before: { status: r.status }, after: { status: "SUBMITTED" } });
    const note = { title: `New hiring brief: ${r.content.title}`, body: c.displayName, href: `/miyodesk/requirements/${id}` };
    await notifyStaff(tx, ["ADMIN", "SUPERADMIN"], note);
    await notify(tx, [r.managerId], note);
  });
}

const NEXT: Partial<Record<RequirementStatus, RequirementStatus[]>> = { SUBMITTED: ["IN_REVIEW", "CHANGES_REQUESTED", "ACCEPTED", "REJECTED"], IN_REVIEW: ["CHANGES_REQUESTED", "ACCEPTED", "REJECTED"], ACCEPTED: ["CLOSED"] };
export const requirementMoves = (s: RequirementStatus) => NEXT[s] ?? [];

export async function decideRequirement(actor: Actor, id: string, to: string, note = "") {
  await need(actor, "requirements.manage", "requirement", id);
  const reviewNote = note.trim().slice(0, 1000);
  if ((to === "CHANGES_REQUESTED" || to === "REJECTED") && !reviewNote) fail("INVALID", "Add a note for the company.");
  await db.transaction(async (tx) => {
    const [r] = await tx.select().from(recRequirements).where(eq(recRequirements.id, id)).for("update");
    if (!r || r.status === "DRAFT") return fail("NOT_FOUND", "We could not find that requirement.");
    if (!requirementMoves(r.status).includes(to as RequirementStatus)) fail("CONFLICT", "That step is not available now. Reload the page.");
    await tx.update(recRequirements).set({ status: to as RequirementStatus, reviewNote, version: r.version + 1, updatedAt: new Date() }).where(eq(recRequirements.id, id));
    await audit(tx, actor, { action: "requirement.status_change", resource: "requirement", resourceId: id, before: { status: r.status }, after: { status: to }, metadata: reviewNote ? { note: reviewNote } : {} });
    await notify(tx, [r.createdBy], { title: `${r.content.title}: ${to.toLowerCase().replace("_", " ")}`, body: reviewNote, href: `/company/requirements/${id}` });
  });
}

export async function assignRequirement(actor: Actor, id: string, managerId: string | null) {
  await need(actor, "requirements.manage", "requirement", id);
  await db.transaction(async (tx) => {
    const [r] = await tx.select().from(recRequirements).where(eq(recRequirements.id, id)).for("update");
    if (!r || r.status === "DRAFT") return fail("NOT_FOUND", "We could not find that requirement.");
    if (r.managerId === managerId) return;
    if (managerId) {
      const [m] = await tx.execute<{ ok: number }>(sql`select 1 as ok from rec_staff s join rec_users u on u.id = s.user_id where s.user_id = ${managerId} and s.role = 'MANAGER' and u.suspended_at is null`).then((x) => x.rows);
      if (!m) fail("INVALID", "Pick an active Manager.");
    }
    await tx.update(recRequirements).set({ managerId, updatedAt: new Date() }).where(eq(recRequirements.id, id));
    await audit(tx, actor, { action: "requirement.assign", resource: "requirement", resourceId: id, before: { managerId: r.managerId }, after: { managerId } });
    await notify(tx, [managerId], { title: `Assigned to you: ${r.content.title}`, href: `/miyodesk/requirements/${id}` });
  });
}

export async function listRequirements(actor: Actor, f: { q?: string; status?: string; page?: number } = {}) {
  const { page, offset } = paged(f.page);
  const where: (SQL | undefined)[] = [];
  if (actor.role === "COMPANY") where.push(eq(recRequirements.companyId, (await needCompany(actor)).id));
  else {
    await need(actor, "requirements.view", "requirement");
    where.push(sql`${recRequirements.status} <> 'DRAFT'`, can(actor, "requirements.manage") ? undefined : eq(recRequirements.managerId, actor.userId));
  }
  if (f.q?.trim()) where.push(or(ilike(sql`${recRequirements.content}->>'title'`, like(f.q)), ilike(recCompanies.displayName, like(f.q))));
  if (REQUIREMENT_STATUSES.includes(f.status as RequirementStatus)) where.push(eq(recRequirements.status, f.status as RequirementStatus));
  const cond = and(...where);
  const [rows, [{ total }]] = await Promise.all([
    db.select({ id: recRequirements.id, status: recRequirements.status, content: recRequirements.content, companyName: recCompanies.displayName, managerId: recRequirements.managerId, updatedAt: recRequirements.updatedAt, submittedAt: recRequirements.submittedAt }).from(recRequirements).innerJoin(recCompanies, eq(recCompanies.id, recRequirements.companyId)).where(cond).orderBy(desc(recRequirements.updatedAt), asc(recRequirements.id)).limit(PAGE_SIZE).offset(offset),
    db.select({ total: count() }).from(recRequirements).innerJoin(recCompanies, eq(recCompanies.id, recRequirements.companyId)).where(cond),
  ]);
  return { rows, total, page };
}

const JOB_COLUMNS = { id: recJobs.id, ref: recJobs.ref, title: recJobs.title, location: recJobs.location, status: recJobs.status, publishedAt: recJobs.publishedAt, deadline: recJobs.deadline };

/** One requirement. The company sees its own brief and shared people; staff also see which manager has it. */
export async function getRequirement(actor: Actor, id: string) {
  const company = actor.role === "COMPANY" ? await needCompany(actor) : null;
  if (!company) await need(actor, "requirements.view", "requirement", id);
  const [row] = await db.select({ requirement: recRequirements, companyName: recCompanies.displayName, companyStatus: recCompanies.status }).from(recRequirements).innerJoin(recCompanies, eq(recCompanies.id, recRequirements.companyId)).where(eq(recRequirements.id, id));
  const ok = row && (company ? row.requirement.companyId === company.id : row.requirement.status !== "DRAFT" && (can(actor, "requirements.manage") || row.requirement.managerId === actor.userId));
  if (!ok) return deny(actor, "requirement.view", "requirement", id, true);
  // A requirement and its jobs are assigned separately: a Manager sees only the jobs, and their people, that are theirs.
  const mine = company || can(actor, "jobs.viewAll") ? undefined : eq(recJobs.managerId, actor.userId);
  const [jobs, shortlist] = await Promise.all([
    db.select(JOB_COLUMNS).from(recJobs).where(and(eq(recJobs.requirementId, id), mine, company ? inArray(recJobs.status, ["PUBLISHED", "CLOSED"]) : undefined)),
    shortlistFor(id, mine),
  ]);
  return { ...row, jobs, shortlist };
}

/** The company's own public or closed jobs. Drafts, internal notes and applicant numbers stay with MIYO Desk. */
export async function companyJobs(actor: Actor) {
  const { id } = await needCompany(actor);
  return db.select(JOB_COLUMNS).from(recJobs).where(and(eq(recJobs.companyId, id), inArray(recJobs.status, ["PUBLISHED", "CLOSED"]))).orderBy(desc(recJobs.publishedAt));
}

/* ---- Shortlists ---- */

async function shortlistFor(requirementId: string, mine?: SQL) {
  // Only what the company needs. No email, phone, status, reference or recruiter notes.
  const items = await db.select({ id: recShortlistItems.id, applicationId: recShortlistItems.applicationId, name: recApplications.fullName, location: recApplications.location, documentId: recApplications.documentId, jobTitle: recJobs.title, summary: recShortlistItems.summary, createdAt: recShortlistItems.createdAt }).from(recShortlistItems).innerJoin(recApplications, eq(recApplications.id, recShortlistItems.applicationId)).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(and(eq(recShortlistItems.requirementId, requirementId), mine, isNull(recShortlistItems.withdrawnAt), isNotNull(recApplications.shareConsentAt))).orderBy(asc(recShortlistItems.createdAt));
  const feedback = items.length ? await db.select({ id: recShortlistFeedback.id, itemId: recShortlistFeedback.itemId, decision: recShortlistFeedback.decision, comment: recShortlistFeedback.comment, at: recShortlistFeedback.createdAt, by: recUsers.name }).from(recShortlistFeedback).innerJoin(recUsers, eq(recUsers.id, recShortlistFeedback.createdBy)).where(inArray(recShortlistFeedback.itemId, items.map((i) => i.id))).orderBy(desc(recShortlistFeedback.createdAt)) : [];
  return items.map((i) => ({ ...i, feedback: feedback.filter((f) => f.itemId === i.id) }));
}

export async function shareCandidate(actor: Actor, applicationId: string, summary = "") {
  await need(actor, "requirements.manage", "application", applicationId);
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ app: recApplications, requirementId: recJobs.requirementId }).from(recApplications).innerJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(eq(recApplications.id, applicationId)).for("update", { of: recApplications });
    if (!row?.requirementId) return fail("CONFLICT", "This application is not for a company requirement.");
    if (!row.app.shareConsentAt) fail("CONFLICT", "The candidate has not agreed to be shown to the hiring company.");
    if (!["SHORTLISTED", "INTERVIEW_SCHEDULED", "SELECTED"].includes(row.app.status)) fail("CONFLICT", "Shortlist the candidate first.");
    const [req] = await tx.select().from(recRequirements).where(eq(recRequirements.id, row.requirementId));
    if (req.status !== "ACCEPTED") fail("CONFLICT", "Accept the company's requirement first.");
    const v = { summary: summary.trim().slice(0, 2000), sharedBy: actor.userId, withdrawnAt: null };
    const [item] = await tx.insert(recShortlistItems).values({ requirementId: req.id, applicationId, ...v }).onConflictDoUpdate({ target: [recShortlistItems.requirementId, recShortlistItems.applicationId], set: v }).returning();
    await audit(tx, actor, { action: "shortlist.share", resource: "application", resourceId: applicationId, metadata: { requirementId: req.id, companyId: req.companyId, itemId: item.id } });
    await notify(tx, [req.createdBy], { title: `Shortlist updated: ${req.content.title}`, href: `/company/requirements/${req.id}` });
  });
}

export async function unshareCandidate(actor: Actor, itemId: string) {
  await need(actor, "requirements.manage", "shortlist_item", itemId);
  await db.transaction(async (tx) => {
    const [item] = await tx.update(recShortlistItems).set({ withdrawnAt: new Date() }).where(and(eq(recShortlistItems.id, itemId), isNull(recShortlistItems.withdrawnAt))).returning();
    if (!item) return fail("NOT_FOUND", "That person is not on the shortlist now.");
    await audit(tx, actor, { action: "shortlist.unshare", resource: "application", resourceId: item.applicationId, metadata: { requirementId: item.requirementId, itemId } });
  });
}

const FeedbackInput = z.object({ decision: z.enum(["INTERVIEW", "HOLD", "DECLINE"], "Pick an answer."), comment: text(2000) });

export async function giveFeedback(actor: Actor, itemId: string, raw: unknown) {
  const company = await needCompany(actor);
  const v = parse(FeedbackInput, raw);
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ requirement: recRequirements, withdrawnAt: recShortlistItems.withdrawnAt, consent: recApplications.shareConsentAt, applicationId: recApplications.id, managerId: recJobs.managerId }).from(recShortlistItems).innerJoin(recRequirements, eq(recRequirements.id, recShortlistItems.requirementId)).innerJoin(recApplications, eq(recApplications.id, recShortlistItems.applicationId)).leftJoin(recJobs, eq(recJobs.id, recApplications.jobId)).where(eq(recShortlistItems.id, itemId));
    if (!row || row.requirement.companyId !== company.id || row.withdrawnAt || !row.consent) return deny(actor, "shortlist.feedback", "shortlist_item", itemId, true);
    await tx.insert(recShortlistFeedback).values({ itemId, ...v, createdBy: actor.userId });
    await audit(tx, actor, { action: "shortlist.feedback", resource: "application", resourceId: row.applicationId, after: { decision: v.decision }, metadata: { itemId } });
    const note = { title: `Shortlist feedback: ${row.requirement.content.title}`, body: v.decision.toLowerCase(), href: `/miyodesk/applications/${row.applicationId}` };
    await notify(tx, [row.managerId], note);
    await notifyStaff(tx, ["ADMIN", "SUPERADMIN"], note);
  });
}
