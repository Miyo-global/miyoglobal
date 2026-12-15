import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { draftMode } from "next/headers";
import { coerceObject, validate, type Issue, type Values } from "@/cms/fields";
import { findSection, SECTIONS, type Section } from "@/cms/sections";
import { db } from "./db";
import { cmsEntries, cmsRevisions } from "./db/schema";

export const CMS_TAG = "cms";

/** Every published value, one query, cached until the next publish (tag "cms"). */
const loadPublished = unstable_cache(
  async (): Promise<Record<string, Values>> => {
    const rows = await db.select({ key: cmsEntries.key, published: cmsEntries.published }).from(cmsEntries);
    return Object.fromEntries(rows.filter((r) => r.published).map((r) => [r.key, r.published as Values]));
  },
  ["cms-published-v1"],
  { tags: [CMS_TAG] },
);

async function previewing(): Promise<boolean> {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false; // outside a request (build-time helpers, scripts)
  }
}

/**
 * The content of one section for the public site: published values merged over the code defaults. In preview (draft mode,
 * opened from Studio) unpublished drafts are shown. Any DB problem falls back to the defaults, so a page always renders.
 */
export async function getContent<T extends Values>(section: Section<T>): Promise<T> {
  let stored: Values | undefined;
  try {
    if (await previewing()) {
      const [row] = await db.select().from(cmsEntries).where(eq(cmsEntries.key, section.key));
      stored = (row?.draft ?? row?.published ?? undefined) as Values | undefined;
    } else {
      stored = (await loadPublished())[section.key];
    }
  } catch (e) {
    console.error("cms: read failed, using defaults", { key: section.key, message: e instanceof Error ? e.message : String(e) });
  }
  return (stored ? coerceObject(section.fields, stored, section.defaults) : section.defaults) as T;
}

/* ---------- Studio ---------- */

export type EntryState = {
  key: string;
  published: Values | null;
  draft: Values | null;
  publishedAt: Date | null;
  updatedAt: Date | null;
};

export async function listEntries(): Promise<Map<string, EntryState>> {
  const rows = await db.select().from(cmsEntries);
  return new Map(rows.map((r) => [r.key, { key: r.key, published: r.published as Values | null, draft: r.draft as Values | null, publishedAt: r.publishedAt, updatedAt: r.updatedAt }]));
}

/** What the editor opens with: the draft if there is one, else the live content (published or defaults). */
export async function editorState(key: string) {
  const section = findSection(key);
  if (!section) return null;
  const [row] = await db.select().from(cmsEntries).where(eq(cmsEntries.key, key));
  const live = row?.published ? coerceObject(section.fields, row.published as Values, section.defaults) : section.defaults;
  const draft = row?.draft ? coerceObject(section.fields, row.draft as Values, section.defaults) : null;
  const history = await db
    .select({ id: cmsRevisions.id, action: cmsRevisions.action, userId: cmsRevisions.userId, createdAt: cmsRevisions.createdAt })
    .from(cmsRevisions)
    .where(eq(cmsRevisions.key, key))
    .orderBy(desc(cmsRevisions.createdAt))
    .limit(20);
  return { section, live, draft, isCustom: !!row?.published, publishedAt: row?.publishedAt ?? null, updatedAt: row?.updatedAt ?? null, history };
}

export class CmsError extends Error {
  constructor(message: string, readonly issues: Issue[] = []) {
    super(message);
  }
}

function sectionOrThrow(key: string): Section {
  const s = findSection(key);
  if (!s) throw new CmsError("Unknown section");
  return s;
}

export async function saveDraft(key: string, value: unknown, userId: string) {
  const section = sectionOrThrow(key);
  const res = validate(section.fields, value, section.defaults);
  if (!res.ok) throw new CmsError(res.issues[0]?.message ?? "Check the highlighted fields", res.issues);
  const now = new Date();
  await db
    .insert(cmsEntries)
    .values({ key, draft: res.value, updatedAt: now, updatedBy: userId })
    .onConflictDoUpdate({ target: cmsEntries.key, set: { draft: res.value, updatedAt: now, updatedBy: userId } });
  return res.value;
}

/** Revalidates every public page (content can appear site-wide: footer, CTA band). */
export function refreshSite() {
  revalidateTag(CMS_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

/** Publishes the draft (or the given value). Returns the published value. */
export async function publish(key: string, userId: string, value?: unknown) {
  const section = sectionOrThrow(key);
  let data: Values;
  if (value !== undefined) {
    data = await saveDraft(key, value, userId);
  } else {
    const [row] = await db.select().from(cmsEntries).where(eq(cmsEntries.key, key));
    if (!row?.draft) throw new CmsError("Nothing to publish");
    const res = validate(section.fields, row.draft, section.defaults);
    if (!res.ok) throw new CmsError(res.issues[0]?.message ?? "The draft has errors", res.issues);
    data = res.value;
  }
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .insert(cmsEntries)
      .values({ key, published: data, draft: null, publishedAt: now, publishedBy: userId, updatedAt: now, updatedBy: userId })
      .onConflictDoUpdate({ target: cmsEntries.key, set: { published: data, draft: null, publishedAt: now, publishedBy: userId, updatedAt: now, updatedBy: userId } });
    await tx.insert(cmsRevisions).values({ key, action: "publish", data, userId });
  });
  refreshSite();
  return data;
}

export async function discardDraft(key: string, userId: string) {
  sectionOrThrow(key);
  await db.update(cmsEntries).set({ draft: null, updatedAt: new Date(), updatedBy: userId }).where(eq(cmsEntries.key, key));
}

/** Puts the code defaults live again (kept in history, so it can be undone by restoring a revision). */
export async function resetToDefaults(key: string, userId: string) {
  sectionOrThrow(key);
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .insert(cmsEntries)
      .values({ key, published: null, draft: null, publishedAt: now, publishedBy: userId, updatedAt: now, updatedBy: userId })
      .onConflictDoUpdate({ target: cmsEntries.key, set: { published: null, draft: null, publishedAt: now, publishedBy: userId, updatedAt: now, updatedBy: userId } });
    await tx.insert(cmsRevisions).values({ key, action: "reset", data: null, userId });
  });
  refreshSite();
}

/** Loads an old revision into the draft, for review before publishing again. */
export async function restoreRevision(id: number, userId: string) {
  const [rev] = await db.select().from(cmsRevisions).where(eq(cmsRevisions.id, id));
  if (!rev) throw new CmsError("Revision not found");
  const section = sectionOrThrow(rev.key);
  const value = rev.data ? coerceObject(section.fields, rev.data as Values, section.defaults) : section.defaults;
  await saveDraft(rev.key, value, userId);
  return rev.key;
}

export function allSectionKeys() {
  return SECTIONS.map((s) => s.key);
}

/* ---------- Preview links (Studio host -> public host) ---------- */

const PREVIEW_TTL_MS = 60 * 60 * 1000;

function previewSecret() {
  const s = process.env.BETTER_AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET is not set");
  return `cms-preview:${s ?? "dev-secret"}`;
}

/** A short-lived signed token that turns on draft mode on the public host. */
export function previewToken(now = Date.now()): string {
  const exp = String(now + PREVIEW_TTL_MS);
  const sig = createHmac("sha256", previewSecret()).update(exp).digest("base64url");
  return `${exp}.${sig}`;
}

export function verifyPreviewToken(token: string, now = Date.now()): boolean {
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < now) return false;
  const want = Buffer.from(createHmac("sha256", previewSecret()).update(exp).digest("base64url"));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}
