import {
  boolean,
  customType,
  real,
  uniqueIndex,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";
export * from "./recruit-schema";

export const postStatus = pgEnum("post_status", ["draft", "scheduled", "published", "archived"]);

export const authors = pgTable("authors", {
  id: serial("id").primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  bio: text("bio").notNull().default(""),
  credentials: text("credentials").notNull().default(""),
  sameAs: jsonb("same_as").$type<string[]>().notNull().default([]),
  avatarUrl: text("avatar_url"),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
});

export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  avifUrl: text("avif_url"),
  ogUrl: text("og_url"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  blurDataUrl: text("blur_data_url"),
  alt: text("alt").notNull(),
  bytes: integer("bytes").notNull(),
  uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type FaqItem = { q: string; a: string };

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull().default(""),
    metaTitle: text("meta_title").notNull().default(""),
    metaDescription: text("meta_description").notNull().default(""),
    excerpt: text("excerpt").notNull().default(""),
    quickAnswer: text("quick_answer").notNull().default(""),
    content: jsonb("content").$type<Record<string, unknown>>().notNull().default({ type: "doc", content: [] }),
    sources: jsonb("sources").$type<{ title: string; url: string }[]>().notNull().default([]),
    faq: jsonb("faq").$type<FaqItem[]>().notNull().default([]),
    customJsonLd: text("custom_json_ld"),
    status: postStatus("status").notNull().default("draft"),
    authorId: integer("author_id").references(() => authors.id, { onDelete: "set null" }),
    reviewerId: integer("reviewer_id").references(() => authors.id, { onDelete: "set null" }),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    coverMediaId: integer("cover_media_id").references(() => media.id, { onDelete: "set null" }),
    focusKeyword: text("focus_keyword").notNull().default(""),
    cluster: text("cluster").notNull().default(""),
    noindex: boolean("noindex").notNull().default(false),
    nofollow: boolean("nofollow").notNull().default(false),
    ogTitle: text("og_title").notNull().default(""),
    ogDescription: text("og_description").notNull().default(""),
    readingMinutes: integer("reading_minutes").notNull().default(1),
    publishedAt: timestamp("published_at"),
    scheduledAt: timestamp("scheduled_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("posts_status_published_idx").on(t.status, t.publishedAt),
    index("posts_category_idx").on(t.categoryId),
  ],
);

export const postTags = pgTable(
  "post_tags",
  {
    postId: integer("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] })],
);

export const revisions = pgTable(
  "revisions",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    content: jsonb("content").$type<Record<string, unknown>>().notNull(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("revisions_post_idx").on(t.postId, t.createdAt)],
);

export const redirects = pgTable(
  "redirects",
  {
    id: serial("id").primaryKey(),
    fromPath: text("from_path").notNull().unique(),
    toPath: text("to_path").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id"),
    action: text("action").notNull(),
    target: text("target").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

export const contactRateLimit = pgTable(
  "contact_rate_limit",
  {
    id: serial("id").primaryKey(),
    key: text("key").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("contact_rate_key_idx").on(t.key, t.createdAt)],
);

/* Candidate accounts (staging: candidate portal without the ATS). Sign-in by emailed code/link or Google; no passwords. */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

export const candidates = pgTable(
  "candidates",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    fullName: text("full_name").notNull(),
    phone: text("phone"),
    currentTitle: text("current_title"),
    experienceYears: real("experience_years"),
    noticePeriodDays: integer("notice_period_days"),
    location: text("location"),
    expectedCtc: text("expected_ctc"),
    linkedinUrl: text("linkedin_url"),
    qualification: text("qualification"),
    university: text("university"),
    graduationYear: integer("graduation_year"),
    skills: jsonb("skills").$type<string[]>().notNull().default([]),
    preferredLocations: jsonb("preferred_locations").$type<string[]>().notNull().default([]),
    currentCtc: text("current_ctc"),
    /** When the candidate agreed to the privacy notice for storing their profile. */
    consentAt: timestamp("consent_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    lastActiveAt: timestamp("last_active_at"),
  },
  (t) => [uniqueIndex("candidates_email_idx").on(t.email)],
);

export const candidateSessions = pgTable(
  "candidate_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    candidateId: text("candidate_id").notNull().references(() => candidates.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("candidate_sessions_candidate_idx").on(t.candidateId)],
);

export const candidateLoginCodes = pgTable(
  "candidate_login_codes",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    codeHash: text("code_hash").notNull(),
    linkHash: text("link_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("candidate_login_codes_email_idx").on(t.email, t.createdAt), uniqueIndex("candidate_login_codes_link_idx").on(t.linkHash)],
);

export const candidateDocuments = pgTable(
  "candidate_documents",
  {
    id: text("id").primaryKey(),
    candidateId: text("candidate_id").notNull().references(() => candidates.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    data: bytea("data").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("candidate_documents_candidate_idx").on(t.candidateId)],
);

export const candidateApplications = pgTable(
  "candidate_applications",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull(),
    candidateId: text("candidate_id").notNull().references(() => candidates.id, { onDelete: "cascade" }),
    jobRef: text("job_ref").notNull(),
    jobTitle: text("job_title").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    documentId: text("document_id").references(() => candidateDocuments.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("candidate_applications_code_idx").on(t.code), uniqueIndex("candidate_applications_job_idx").on(t.candidateId, t.jobRef)],
);

export const candidateReferrals = pgTable(
  "candidate_referrals",
  {
    id: text("id").primaryKey(),
    referrerId: text("referrer_id").notNull().references(() => candidates.id, { onDelete: "cascade" }),
    candidateName: text("candidate_name").notNull(),
    candidateEmail: text("candidate_email").notNull(),
    candidatePhone: text("candidate_phone"),
    jobRef: text("job_ref").notNull(),
    jobTitle: text("job_title").notNull(),
    documentId: text("document_id").references(() => candidateDocuments.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("candidate_referrals_referrer_idx").on(t.referrerId)],
);

/* Site CMS (Studio > Site content). One row per section in src/cms/sections.ts; values are merged over the code defaults. */
export const cmsEntries = pgTable("cms_entries", {
  key: text("key").primaryKey(),
  /** Unpublished edits. null = nothing pending. */
  draft: jsonb("draft").$type<Record<string, unknown>>(),
  /** What the public site shows. null = code defaults. */
  published: jsonb("published").$type<Record<string, unknown>>(),
  publishedAt: timestamp("published_at"),
  publishedBy: text("published_by"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  updatedBy: text("updated_by"),
});

export const cmsRevisions = pgTable(
  "cms_revisions",
  {
    id: serial("id").primaryKey(),
    key: text("key").notNull(),
    /** publish | reset | promote */
    action: text("action").notNull(),
    data: jsonb("data").$type<Record<string, unknown> | null>(),
    userId: text("user_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("cms_revisions_key_idx").on(t.key, t.createdAt)],
);

/** Image bytes for /media/<name> when R2 is not configured (staging). Same names as the R2 objects. */
export const mediaObjects = pgTable("media_objects", {
  name: text("name").primaryKey(),
  contentType: text("content_type").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
