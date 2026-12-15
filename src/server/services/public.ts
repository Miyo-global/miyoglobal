import "server-only";
import { and, desc, eq, ilike, inArray, max, ne, or, sql } from "drizzle-orm";
import { BLOG_COVERS } from "@/content/blog-covers";
import type { BlogTarget } from "@/lib/blog-path";
import { db } from "../db";
import { authors, categories, media, postTags, posts, tags } from "../db/schema";

export const PER_PAGE = 9;

const live = () => eq(posts.status, "published");

const cardColumns = {
  id: posts.id,
  slug: posts.slug,
  title: posts.title,
  excerpt: posts.excerpt,
  publishedAt: posts.publishedAt,
  updatedAt: posts.updatedAt,
  readingMinutes: posts.readingMinutes,
  categoryName: categories.name,
  categorySlug: categories.slug,
  coverUrl: media.url,
  coverAlt: media.alt,
  coverWidth: media.width,
  coverHeight: media.height,
  coverBlur: media.blurDataUrl,
};

export type CardPost = Awaited<ReturnType<typeof latest>>[number];

/** Static covers (content/blog-covers.ts) win over the Studio cover. */
function withStaticCover<T extends { slug: string; coverUrl: string | null }>(row: T): T {
  const c = BLOG_COVERS[row.slug];
  if (!c) return row;
  return { ...row, coverUrl: c.url, coverAlt: c.alt, coverWidth: c.width, coverHeight: c.height, coverBlur: null };
}

async function cards(where?: ReturnType<typeof and>, limit = PER_PAGE, offset = 0) {
  const rows = await db
    .select(cardColumns)
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(where ? and(live(), where) : live())
    .orderBy(desc(posts.publishedAt))
    .limit(limit)
    .offset(offset);
  return rows.map(withStaticCover);
}

export function latest(limit = PER_PAGE, offset = 0) {
  return cards(undefined, limit, offset);
}

export async function countLive(where?: ReturnType<typeof and>) {
  const rows = await db.select({ n: sql<number>`count(*)::int` }).from(posts).where(where ? and(live(), where) : live());
  return rows[0].n;
}

export function byCategoryId(categoryId: number, limit = PER_PAGE, offset = 0) {
  return cards(eq(posts.categoryId, categoryId), limit, offset);
}

/** False when a DB-backed blog URL has nothing to show (unknown slug, page past the end). */
export async function blogTargetExists(t: BlogTarget): Promise<boolean> {
  if (t.kind === "page") return Number.isInteger(t.n) && t.n >= 1 && t.n <= (await blogPages());
  const table = { post: posts, author: authors, category: categories, tag: tags }[t.kind];
  const where = t.kind === "post" ? and(live(), eq(posts.slug, t.slug)) : eq(table.slug, t.slug);
  const rows = await db.select({ one: sql`1` }).from(table).where(where).limit(1);
  return rows.length > 0;
}

/** Number of /blog index pages: page 1 holds a featured post plus PER_PAGE cards. */
export async function blogPages() {
  return Math.max(1, Math.ceil(Math.max((await countLive()) - 1, 0) / PER_PAGE));
}

export const countByCategory = (categoryId: number) => countLive(eq(posts.categoryId, categoryId));

export async function byTagId(tagId: number, limit = 48) {
  const ids = await db.select({ id: postTags.postId }).from(postTags).where(eq(postTags.tagId, tagId));
  if (!ids.length) return [];
  return cards(inArray(posts.id, ids.map((i) => i.id)), limit);
}

export const byAuthorId = (authorId: number, limit = 48) => cards(eq(posts.authorId, authorId), limit);

export function search(q: string, limit = 24) {
  const like = `%${q.replace(/[%_\\]/g, "")}%`;
  return cards(or(ilike(posts.title, like), ilike(posts.excerpt, like), ilike(posts.focusKeyword, like)), limit);
}

export async function categoriesWithPosts() {
  return db
    .select({ id: categories.id, slug: categories.slug, name: categories.name, description: categories.description })
    .from(categories)
    .where(sql`exists (select 1 from ${posts} where ${posts.categoryId} = ${categories.id} and ${posts.status} = 'published')`)
    .orderBy(categories.name);
}

export const getCategory = async (slug: string) => (await db.select().from(categories).where(eq(categories.slug, slug)))[0] ?? null;
export const getTag = async (slug: string) => (await db.select().from(tags).where(eq(tags.slug, slug)))[0] ?? null;
export const getAuthor = async (slug: string) => (await db.select().from(authors).where(eq(authors.slug, slug)))[0] ?? null;

export const getPostBySlug = (slug: string) => loadPost(and(live(), eq(posts.slug, slug)));

export const getPostById = (id: number) => loadPost(eq(posts.id, id));

export type PostData = NonNullable<Awaited<ReturnType<typeof loadPost>>>;

async function loadPost(where: ReturnType<typeof and>) {
  const [row] = await db
    .select({
      post: posts,
      categoryName: categories.name,
      categorySlug: categories.slug,
      cover: media,
    })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(where);
  if (!row) return null;
  const sc = BLOG_COVERS[row.post.slug];
  if (sc) {
    const id = row.cover?.id ?? 0;
    row.cover = { ...(row.cover ?? ({} as NonNullable<typeof row.cover>)), id, url: sc.url, avifUrl: null, ogUrl: sc.ogUrl, alt: sc.alt, width: sc.width, height: sc.height, blurDataUrl: null };
  }
  const [author] = row.post.authorId ? await db.select().from(authors).where(eq(authors.id, row.post.authorId)) : [];
  const [reviewer] = row.post.reviewerId ? await db.select().from(authors).where(eq(authors.id, row.post.reviewerId)) : [];
  const postTagRows = await db
    .select({ id: tags.id, slug: tags.slug, name: tags.name })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, row.post.id));
  return { ...row, author: author ?? null, reviewer: reviewer ?? null, tags: postTagRows };
}

export async function related(postId: number, categoryId: number | null, tagIds: number[], limit = 3) {
  const tagged = tagIds.length
    ? (await db.select({ id: postTags.postId }).from(postTags).where(inArray(postTags.tagId, tagIds))).map((r) => r.id)
    : [];
  const conds = [categoryId ? eq(posts.categoryId, categoryId) : undefined, tagged.length ? inArray(posts.id, tagged) : undefined].filter((c) => c !== undefined);
  if (!conds.length) return cards(ne(posts.id, postId), limit);
  const rows = await cards(and(ne(posts.id, postId), or(...conds)), limit);
  return rows.length >= limit ? rows : [...rows, ...(await cards(ne(posts.id, postId), limit + rows.length)).filter((r) => !rows.some((x) => x.id === r.id))].slice(0, limit);
}

/** A tag page needs this many published posts to be indexable; with fewer it is one card and no copy. */
export const TAG_MIN_POSTS = 2;

/** Indexable content for the sitemaps, feed and llms.txt: published posts that are not noindex, and the listings that contain them. */
export async function sitemapEntries() {
  const indexable = and(live(), eq(posts.noindex, false));
  const listing = { updatedAt: max(posts.updatedAt) };
  const [postRows, cats, tgs, auths] = await Promise.all([
    db
      .select({ slug: posts.slug, updatedAt: posts.updatedAt, publishedAt: posts.publishedAt, title: posts.title, excerpt: posts.excerpt, coverUrl: media.url })
      .from(posts)
      .leftJoin(media, eq(posts.coverMediaId, media.id))
      .where(indexable)
      .orderBy(desc(posts.publishedAt)),
    db.select({ slug: categories.slug, ...listing }).from(categories).innerJoin(posts, and(eq(posts.categoryId, categories.id), indexable)).groupBy(categories.slug),
    db
      .select({ slug: tags.slug, ...listing })
      .from(tags)
      .innerJoin(postTags, eq(postTags.tagId, tags.id))
      .innerJoin(posts, and(eq(posts.id, postTags.postId), indexable))
      .groupBy(tags.slug)
      .having(sql`count(*) >= ${TAG_MIN_POSTS}`),
    db.select({ slug: authors.slug, ...listing }).from(authors).innerJoin(posts, and(eq(posts.authorId, authors.id), indexable)).groupBy(authors.slug),
  ]);
  return { posts: postRows.map((p) => (BLOG_COVERS[p.slug] ? { ...p, coverUrl: BLOG_COVERS[p.slug].url } : p)), categories: cats, tags: tgs, authors: auths };
}
