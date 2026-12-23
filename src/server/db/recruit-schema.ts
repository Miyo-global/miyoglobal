/**
 * Recruitment platform (candidates, companies, MIYO Desk). Every table is prefixed rec_ and none references the Studio/CMS
 * tables: a recruitment identity can never carry a CMS role. Timestamps are timestamptz (UTC).
 */
import { sql } from "drizzle-orm";
import { bigint, boolean, customType, index, integer, jsonb, pgSequence, pgTable, real, text, timestamp, uniqueIndex, check, type AnyPgColumn } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });
const ts = (name: string) => timestamp(name, { withTimezone: true });
const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const created = () => ts("created_at").defaultNow().notNull();
const updated = () => ts("updated_at").defaultNow().notNull();
const oneOf = (name: string, col: AnyPgColumn, values: readonly string[]) => check(name, sql`${col} in (${sql.raw(values.map((v) => `'${v}'`).join(","))})`);

export const ACCOUNT_TYPES = ["candidate", "company", "staff"] as const;
export const STAFF_ROLES = ["SUPERADMIN", "ADMIN", "MANAGER"] as const;
export const JOB_STATUSES = ["DRAFT", "PENDING_APPROVAL", "PUBLISHED", "CLOSED", "ARCHIVED"] as const;
export const APPLICATION_STATUSES = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW_SCHEDULED", "SELECTED", "REJECTED", "WITHDRAWN"] as const;
export const REQUIREMENT_STATUSES = ["DRAFT", "SUBMITTED", "IN_REVIEW", "CHANGES_REQUESTED", "ACCEPTED", "REJECTED", "CLOSED"] as const;
export const COMPANY_STATUSES = ["UNVERIFIED", "PENDING", "VERIFIED", "REJECTED"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export type JobStatus = (typeof JOB_STATUSES)[number];
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number];
export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

/* ---- Identity (Better Auth models) ---- */

export const recUsers = pgTable("rec_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull().default(""),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  /** Null until the server assigns one after a verified sign-in. Null has no access to anything. */
  accountType: text("account_type").$type<(typeof ACCOUNT_TYPES)[number]>(),
  suspendedAt: ts("suspended_at"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [oneOf("rec_users_type_ck", t.accountType, ACCOUNT_TYPES)]);

export const recSessions = pgTable("rec_sessions", {
  id: text("id").primaryKey(),
  expiresAt: ts("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: created(),
  updatedAt: updated(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => recUsers.id, { onDelete: "cascade" }),
  /** Set only by the server after an authenticator or recovery code is accepted for this session. */
  mfaAt: ts("mfa_at"),
}, (t) => [index("rec_sessions_user_idx").on(t.userId)]);

export const recAccounts = pgTable("rec_accounts", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => recUsers.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: ts("access_token_expires_at"),
  refreshTokenExpiresAt: ts("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [index("rec_accounts_user_idx").on(t.userId)]);

export const recVerifications = pgTable("rec_verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [index("rec_verifications_identifier_idx").on(t.identifier)]);

export const recTwoFactors = pgTable("rec_two_factors", {
  id: text("id").primaryKey(),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  userId: text("user_id").notNull().unique().references(() => recUsers.id, { onDelete: "cascade" }),
  verified: boolean("verified").default(true),
  failedVerificationCount: integer("failed_verification_count").default(0),
  lockedUntil: ts("locked_until"),
});

/** Fixed-window counters, incremented atomically. `key` holds a hash for anything derived from an email address. */
export const recRateLimits = pgTable("rec_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: ts("reset_at").notNull(),
});

/* ---- Staff ---- */

export const recStaff = pgTable("rec_staff", {
  userId: text("user_id").primaryKey().references(() => recUsers.id, { onDelete: "restrict" }),
  role: text("role").$type<StaffRole>().notNull(),
  invitedBy: text("invited_by").references(() => recUsers.id),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [oneOf("rec_staff_role_ck", t.role, STAFF_ROLES)]);

export const recStaffInvitations = pgTable("rec_staff_invitations", {
  id: id(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: text("role").$type<StaffRole>().notNull(),
  /** SHA-256 of the emailed token. */
  tokenHash: text("token_hash").notNull().unique(),
  invitedBy: text("invited_by").references(() => recUsers.id),
  expiresAt: ts("expires_at").notNull(),
  acceptedAt: ts("accepted_at"),
  revokedAt: ts("revoked_at"),
  createdAt: created(),
}, (t) => [
  oneOf("rec_staff_invitations_role_ck", t.role, STAFF_ROLES),
  uniqueIndex("rec_staff_invitations_open_idx").on(t.email).where(sql`${t.acceptedAt} is null and ${t.revokedAt} is null`),
]);

/* ---- Private files (CVs, company documents). Bytes live in the isolated staging database; no public URL exists. ---- */

export const recDocuments = pgTable("rec_documents", {
  id: id(),
  ownerId: text("owner_id").notNull().references(() => recUsers.id, { onDelete: "restrict" }),
  companyId: text("company_id").references((): AnyPgColumn => recCompanies.id, { onDelete: "restrict" }),
  kind: text("kind").$type<"cv" | "company">().notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  sha256: text("sha256").notNull(),
  data: bytea("data").notNull(),
  createdAt: created(),
}, (t) => [oneOf("rec_documents_kind_ck", t.kind, ["cv", "company"]), index("rec_documents_owner_idx").on(t.ownerId), index("rec_documents_company_idx").on(t.companyId)]);

/* ---- Candidates ---- */

export const recCandidates = pgTable("rec_candidates", {
  userId: text("user_id").primaryKey().references(() => recUsers.id, { onDelete: "restrict" }),
  fullName: text("full_name").notNull().default(""),
  phone: text("phone").notNull().default(""),
  location: text("location").notNull().default(""),
  headline: text("headline").notNull().default(""),
  experienceYears: real("experience_years"),
  experience: text("experience").notNull().default(""),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  cvId: text("cv_id").references(() => recDocuments.id, { onDelete: "set null" }),
  createdAt: created(),
  updatedAt: updated(),
});

/* ---- Companies ---- */

export const recCompanies = pgTable("rec_companies", {
  id: id(),
  legalName: text("legal_name").notNull(),
  displayName: text("display_name").notNull(),
  domain: text("domain").notNull().unique(),
  website: text("website").notNull().default(""),
  country: text("country").notNull().default("IN"),
  city: text("city").notNull().default(""),
  sizeBand: text("size_band").notNull().default(""),
  about: text("about").notNull().default(""),
  status: text("status").$type<CompanyStatus>().notNull().default("UNVERIFIED"),
  version: integer("version").notNull().default(1),
  createdBy: text("created_by").notNull().references(() => recUsers.id),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [oneOf("rec_companies_status_ck", t.status, COMPANY_STATUSES)]);

/** A person belongs to at most one company. REQUESTED grants nothing until an owner or MIYO Desk approves. */
export const recCompanyMembers = pgTable("rec_company_members", {
  id: id(),
  companyId: text("company_id").notNull().references(() => recCompanies.id, { onDelete: "restrict" }),
  userId: text("user_id").notNull().unique().references(() => recUsers.id, { onDelete: "restrict" }),
  role: text("role").$type<"OWNER" | "MEMBER">().notNull().default("MEMBER"),
  status: text("status").$type<"ACTIVE" | "REQUESTED" | "DECLINED" | "REMOVED">().notNull(),
  title: text("title").notNull().default(""),
  decidedBy: text("decided_by").references(() => recUsers.id),
  decidedAt: ts("decided_at"),
  createdAt: created(),
}, (t) => [
  oneOf("rec_company_members_role_ck", t.role, ["OWNER", "MEMBER"]),
  oneOf("rec_company_members_status_ck", t.status, ["ACTIVE", "REQUESTED", "DECLINED", "REMOVED"]),
  index("rec_company_members_company_idx").on(t.companyId, t.status),
]);

export const recVerificationCases = pgTable("rec_verification_cases", {
  id: id(),
  companyId: text("company_id").notNull().references(() => recCompanies.id, { onDelete: "restrict" }),
  status: text("status").$type<"SUBMITTED" | "APPROVED" | "REJECTED">().notNull().default("SUBMITTED"),
  registrationType: text("registration_type").notNull(),
  registrationNumber: text("registration_number").notNull(),
  note: text("note").notNull().default(""),
  documentIds: jsonb("document_ids").$type<string[]>().notNull().default([]),
  submittedBy: text("submitted_by").notNull().references(() => recUsers.id),
  decidedBy: text("decided_by").references(() => recUsers.id),
  decidedAt: ts("decided_at"),
  /** Shown to the company. */
  decisionNote: text("decision_note").notNull().default(""),
  createdAt: created(),
}, (t) => [
  oneOf("rec_verification_cases_status_ck", t.status, ["SUBMITTED", "APPROVED", "REJECTED"]),
  uniqueIndex("rec_verification_open_idx").on(t.companyId).where(sql`${t.status} = 'SUBMITTED'`),
  index("rec_verification_status_idx").on(t.status, t.createdAt),
]);

export type RequirementContent = {
  title: string; openings: number; location: string; workMode: string; employmentType: string; experience: string;
  mustHave: string[]; niceToHave: string[]; budget: string; startBy: string; description: string;
};

export const recRequirements = pgTable("rec_requirements", {
  id: id(),
  companyId: text("company_id").notNull().references(() => recCompanies.id, { onDelete: "restrict" }),
  status: text("status").$type<RequirementStatus>().notNull().default("DRAFT"),
  content: jsonb("content").$type<RequirementContent>().notNull(),
  createdBy: text("created_by").notNull().references(() => recUsers.id),
  managerId: text("manager_id").references(() => recUsers.id),
  /** Shown to the company. */
  reviewNote: text("review_note").notNull().default(""),
  version: integer("version").notNull().default(1),
  submittedAt: ts("submitted_at"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [oneOf("rec_requirements_status_ck", t.status, REQUIREMENT_STATUSES), index("rec_requirements_company_idx").on(t.companyId, t.status), index("rec_requirements_manager_idx").on(t.managerId)]);

/* ---- Jobs ---- */

export const recJobRefSeq = pgSequence("rec_job_ref_seq", { startWith: 1001 });

export type JobContent = {
  title: string; companyName: string; showCompany: boolean; description: string;
  responsibilities: string[]; requiredSkills: string[]; preferredSkills: string[]; qualifications: string[];
  experienceMin: number | null; experienceMax: number | null;
  salaryMin: number | null; salaryMax: number | null; salaryCurrency: string; showSalary: boolean;
  location: string; country: string; workMode: string; employmentType: string; sector: string; department: string;
  openings: number; /** YYYY-MM-DD, or "" for none. Open through the end of that day in India. */ deadline: string;
};

export const recJobs = pgTable("rec_jobs", {
  id: id(),
  /** Public job ID (e.g. DM053). Never changes: share links use it. */
  ref: text("ref").notNull().unique(),
  slug: text("slug").notNull().unique(),
  status: text("status").$type<JobStatus>().notNull().default("DRAFT"),
  /** What the public sees once PUBLISHED. A Manager's edit to a published job goes to rec_job_revisions instead. */
  content: jsonb("content").$type<JobContent>().notNull(),
  title: text("title").generatedAlwaysAs(sql`content->>'title'`),
  location: text("location").generatedAlwaysAs(sql`content->>'location'`),
  sector: text("sector").generatedAlwaysAs(sql`content->>'sector'`),
  deadline: text("deadline").generatedAlwaysAs(sql`content->>'deadline'`),
  /** Optimistic lock: every write must name the version it read. */
  version: integer("version").notNull().default(1),
  companyId: text("company_id").references(() => recCompanies.id, { onDelete: "restrict" }),
  requirementId: text("requirement_id").references(() => recRequirements.id, { onDelete: "restrict" }),
  managerId: text("manager_id").references(() => recUsers.id),
  internalNotes: text("internal_notes").notNull().default(""),
  reviewNote: text("review_note").notNull().default(""),
  source: text("source").notNull().default("desk"),
  createdBy: text("created_by").references(() => recUsers.id),
  updatedBy: text("updated_by").references(() => recUsers.id),
  publishedAt: ts("published_at"),
  closedAt: ts("closed_at"),
  archivedAt: ts("archived_at"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [
  oneOf("rec_jobs_status_ck", t.status, JOB_STATUSES),
  index("rec_jobs_status_idx").on(t.status, t.publishedAt),
  index("rec_jobs_manager_idx").on(t.managerId),
  index("rec_jobs_company_idx").on(t.companyId),
]);

export const recJobAssignments = pgTable("rec_job_assignments", {
  id: id(),
  jobId: text("job_id").notNull().references(() => recJobs.id, { onDelete: "restrict" }),
  managerId: text("manager_id").notNull().references(() => recUsers.id),
  assignedBy: text("assigned_by").references(() => recUsers.id),
  createdAt: created(),
  endedAt: ts("ended_at"),
}, (t) => [index("rec_job_assignments_job_idx").on(t.jobId)]);

/** Every content change: APPLIED went straight in; PENDING waits for an Admin while the public version stays as it is. */
export const recJobRevisions = pgTable("rec_job_revisions", {
  id: id(),
  jobId: text("job_id").notNull().references(() => recJobs.id, { onDelete: "restrict" }),
  number: integer("number").notNull(),
  status: text("status").$type<"APPLIED" | "PENDING" | "APPROVED" | "REJECTED">().notNull(),
  content: jsonb("content").$type<JobContent>().notNull(),
  baseVersion: integer("base_version").notNull(),
  createdBy: text("created_by").references(() => recUsers.id),
  reviewedBy: text("reviewed_by").references(() => recUsers.id),
  reviewedAt: ts("reviewed_at"),
  reviewNote: text("review_note").notNull().default(""),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [
  oneOf("rec_job_revisions_status_ck", t.status, ["APPLIED", "PENDING", "APPROVED", "REJECTED"]),
  uniqueIndex("rec_job_revisions_number_idx").on(t.jobId, t.number),
  uniqueIndex("rec_job_revisions_pending_idx").on(t.jobId).where(sql`${t.status} = 'PENDING'`),
]);

/* ---- Applications ---- */

export const recApplications = pgTable("rec_applications", {
  id: id(),
  ref: text("ref").notNull().unique(),
  candidateId: text("candidate_id").notNull().references(() => recUsers.id, { onDelete: "restrict" }),
  /** Null: a general CV for future roles. */
  jobId: text("job_id").references(() => recJobs.id, { onDelete: "restrict" }),
  documentId: text("document_id").notNull().references(() => recDocuments.id, { onDelete: "restrict" }),
  /** One per form fill, made by the browser: a retry of the same submission returns the first result. */
  submissionKey: text("submission_key").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  location: text("location").notNull().default(""),
  note: text("note").notNull().default(""),
  status: text("status").$type<ApplicationStatus>().notNull().default("SUBMITTED"),
  consentAt: ts("consent_at").notNull(),
  /** The candidate agreed that MIYO may show this application to the hiring company. Null blocks shortlisting. */
  shareConsentAt: ts("share_consent_at"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [
  oneOf("rec_applications_status_ck", t.status, APPLICATION_STATUSES),
  uniqueIndex("rec_applications_job_idx").on(t.candidateId, t.jobId),
  uniqueIndex("rec_applications_key_idx").on(t.candidateId, t.submissionKey),
  index("rec_applications_by_job_idx").on(t.jobId, t.status),
]);

export const recApplicationEvents = pgTable("rec_application_events", {
  id: id(),
  applicationId: text("application_id").notNull().references(() => recApplications.id, { onDelete: "restrict" }),
  fromStatus: text("from_status").$type<ApplicationStatus>(),
  toStatus: text("to_status").$type<ApplicationStatus>().notNull(),
  /** Staff only. Never sent to the candidate or the company. */
  internalNote: text("internal_note").notNull().default(""),
  actorId: text("actor_id").references(() => recUsers.id),
  createdAt: created(),
}, (t) => [index("rec_application_events_app_idx").on(t.applicationId, t.createdAt)]);

/* ---- Shortlists shared with a company ---- */

export const recShortlistItems = pgTable("rec_shortlist_items", {
  id: id(),
  requirementId: text("requirement_id").notNull().references(() => recRequirements.id, { onDelete: "restrict" }),
  applicationId: text("application_id").notNull().references(() => recApplications.id, { onDelete: "restrict" }),
  /** Written for the company by MIYO Desk. */
  summary: text("summary").notNull().default(""),
  sharedBy: text("shared_by").notNull().references(() => recUsers.id),
  withdrawnAt: ts("withdrawn_at"),
  createdAt: created(),
}, (t) => [uniqueIndex("rec_shortlist_items_unique_idx").on(t.requirementId, t.applicationId)]);

export const recShortlistFeedback = pgTable("rec_shortlist_feedback", {
  id: id(),
  itemId: text("item_id").notNull().references(() => recShortlistItems.id, { onDelete: "restrict" }),
  decision: text("decision").$type<"INTERVIEW" | "HOLD" | "DECLINE">().notNull(),
  comment: text("comment").notNull().default(""),
  createdBy: text("created_by").notNull().references(() => recUsers.id),
  createdAt: created(),
}, (t) => [oneOf("rec_shortlist_feedback_decision_ck", t.decision, ["INTERVIEW", "HOLD", "DECLINE"]), index("rec_shortlist_feedback_item_idx").on(t.itemId)]);

export const recNotifications = pgTable("rec_notifications", {
  id: id(),
  userId: text("user_id").notNull().references(() => recUsers.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  href: text("href").notNull().default(""),
  readAt: ts("read_at"),
  createdAt: created(),
}, (t) => [index("rec_notifications_user_idx").on(t.userId, t.createdAt)]);

/* ---- Audit (append-only: triggers in the migration reject UPDATE, DELETE and TRUNCATE) ---- */

export const recAuditEvents = pgTable("rec_audit_events", {
  id: id(),
  /** Insertion order, for stable paging. */
  seq: bigint("seq", { mode: "number" }).generatedAlwaysAsIdentity(),
  at: ts("at").defaultNow().notNull(),
  /** No foreign key: history must outlive any change to the account. */
  actorId: text("actor_id"),
  actorLabel: text("actor_label").notNull(),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  resourceType: text("resource_type").notNull(),
  resourceId: text("resource_id").notNull().default(""),
  outcome: text("outcome").$type<"SUCCESS" | "FAILURE" | "DENIED">().notNull(),
  requestId: text("request_id").notNull(),
  changedFields: jsonb("changed_fields").$type<string[]>().notNull().default([]),
  before: jsonb("before").$type<Record<string, unknown>>(),
  after: jsonb("after").$type<Record<string, unknown>>(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
}, (t) => [
  oneOf("rec_audit_events_outcome_ck", t.outcome, ["SUCCESS", "FAILURE", "DENIED"]),
  uniqueIndex("rec_audit_events_seq_idx").on(t.seq),
  index("rec_audit_events_resource_idx").on(t.resourceType, t.resourceId, t.seq),
  index("rec_audit_events_actor_idx").on(t.actorId, t.seq),
  index("rec_audit_events_action_idx").on(t.action, t.seq),
  index("rec_audit_events_at_idx").on(t.at),
]);

export const recImportRuns = pgTable("rec_import_runs", {
  id: id(),
  source: text("source").notNull(),
  summary: jsonb("summary").$type<Record<string, unknown>>().notNull(),
  createdAt: created(),
});
