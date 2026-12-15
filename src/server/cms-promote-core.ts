/**
 * Copies published Site content from one database to another (staging -> production). Plain `pg`, no Next.js imports,
 * so the same code runs from Studio and from scripts/cms-promote.mts.
 *
 * What moves: cms_entries.published for the chosen sections (null = "code defaults" moves too), a cms_revisions row on
 * the target for every section, and the bytes of every /media/<name> image the content uses (into media_objects).
 * What never moves: drafts, blog posts, users, candidates, anything else.
 */
import type { Pool, PoolClient } from "pg";
import { imageUrls, type Values } from "@/cms/fields";
import { findSection, SECTIONS } from "@/cms/sections";

export type DiffState = "same" | "changed" | "new-on-target" | "reset-to-defaults";
export type DiffRow = { key: string; label: string; state: DiffState; sourceAt: string | null; targetAt: string | null };

const MEDIA_PATH = /^\/media\/([a-f0-9-]{36}(?:-og|-avif)?\.(?:webp|avif))$/;

type Row = { key: string; published: Values | null; published_at: Date | null };

async function readEntries(c: Pool | PoolClient): Promise<Map<string, Row>> {
  const { rows } = await c.query<Row>("select key, published, published_at from cms_entries");
  return new Map(rows.map((r) => [r.key, r]));
}

export async function targetReady(target: Pool): Promise<string | null> {
  const { rows } = await target.query<{ n: number }>(
    "select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name in ('cms_entries','cms_revisions','media_objects')",
  );
  return rows[0].n === 3 ? null : "The production database does not have the Site content tables yet. Apply drizzle/0003_cms.sql there first.";
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export async function diffContent(source: Pool, target: Pool): Promise<DiffRow[]> {
  const [src, dst] = await Promise.all([readEntries(source), readEntries(target)]);
  return SECTIONS.map((s) => {
    const a = src.get(s.key)?.published ?? null;
    const b = dst.get(s.key)?.published ?? null;
    let state: DiffState = "same";
    if (!same(a, b)) state = a === null ? "reset-to-defaults" : b === null ? "new-on-target" : "changed";
    const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null);
    return { key: s.key, label: s.label, state, sourceAt: iso(src.get(s.key)?.published_at), targetAt: iso(dst.get(s.key)?.published_at) };
  });
}

export type PromoteResult = { promoted: string[]; images: number };

/**
 * Promotes the given sections (all changed ones when `keys` is omitted). One transaction on the target: either every
 * section and image lands, or nothing does. `readImage` supplies bytes for images that are not in the source DB (R2).
 */
export async function promoteContent(
  source: Pool,
  target: Pool,
  opts: { keys?: string[]; actor: string; readImage?: (name: string) => Promise<{ data: Buffer; contentType: string } | null> },
): Promise<PromoteResult> {
  const problem = await targetReady(target);
  if (problem) throw new Error(problem);
  const diff = await diffContent(source, target);
  const wanted = new Set(opts.keys ?? diff.filter((d) => d.state !== "same").map((d) => d.key));
  for (const k of wanted) if (!findSection(k)) throw new Error(`Unknown section ${k}`);
  const src = await readEntries(source);

  const names = new Set<string>();
  for (const k of wanted) {
    const value = src.get(k)?.published;
    const section = findSection(k)!;
    if (value) for (const url of imageUrls(section.fields, value)) {
      const m = MEDIA_PATH.exec(url);
      if (m) {
        names.add(m[1]);
        // The webp has avif and og siblings; carry them too when present.
        const id = m[1].replace(/(-og|-avif)?\.(webp|avif)$/, "");
        names.add(`${id}-avif.avif`);
        names.add(`${id}-og.webp`);
      }
    }
  }

  const images: { name: string; data: Buffer; contentType: string }[] = [];
  for (const name of names) {
    const { rows } = await source.query<{ data: Buffer; content_type: string }>("select data, content_type from media_objects where name = $1", [name]);
    if (rows[0]) images.push({ name, data: rows[0].data, contentType: rows[0].content_type });
    else {
      const fetched = await opts.readImage?.(name);
      if (fetched) images.push({ name, ...fetched });
    }
  }

  const client = await target.connect();
  try {
    await client.query("begin");
    for (const k of wanted) {
      const value = src.get(k)?.published ?? null;
      await client.query(
        `insert into cms_entries (key, published, published_at, published_by, updated_at, updated_by)
         values ($1, $2, now(), $3, now(), $3)
         on conflict (key) do update set published = excluded.published, published_at = now(), published_by = excluded.published_by, updated_at = now(), updated_by = excluded.updated_by`,
        [k, value === null ? null : JSON.stringify(value), opts.actor],
      );
      await client.query("insert into cms_revisions (key, action, data, user_id) values ($1, 'promote', $2, $3)", [k, value === null ? null : JSON.stringify(value), opts.actor]);
    }
    for (const img of images)
      await client.query("insert into media_objects (name, content_type, data) values ($1, $2, $3) on conflict (name) do nothing", [img.name, img.contentType, img.data]);
    await client.query("commit");
  } catch (e) {
    await client.query("rollback").catch(() => null);
    throw e;
  } finally {
    client.release();
  }
  return { promoted: [...wanted], images: images.length };
}

/** Same database on both ends would make promotion a no-op at best; refuse it outright. */
export function sameDatabase(a: string, b: string): boolean {
  try {
    const x = new URL(a);
    const y = new URL(b);
    const host = (u: URL) => u.hostname.replace(/-pooler(?=\.)/, "");
    return host(x) === host(y) && x.pathname === y.pathname;
  } catch {
    return a === b;
  }
}
