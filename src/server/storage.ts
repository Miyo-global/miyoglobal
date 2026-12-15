import "server-only";
import { AwsClient } from "aws4fetch";
import { eq } from "drizzle-orm";
import { NOINDEX } from "@/lib/seo";
import { db } from "./db";
import { mediaObjects } from "./db/schema";

const PRODUCTION_SITE = "https://www.miyoglobal.com";

export const MEDIA_NAME = /^[a-f0-9-]{36}(-og|-avif)?\.(webp|avif)$/;

const CACHE = "public, max-age=31536000, immutable";

const ATTEMPTS = 3;

export class StorageError extends Error {
  name = "StorageError";
  constructor(message: string, readonly status?: number, readonly code?: string) {
    super(message);
  }
}

/** Loggable fields only: never includes credentials or the signed request. */
export function describeError(e: unknown) {
  if (!(e instanceof Error)) return { message: String(e) };
  const cause = e.cause instanceof Error ? e.cause.message : undefined;
  return { name: e.name, message: e.message, status: e instanceof StorageError ? e.status : undefined, code: e instanceof StorageError ? e.code : undefined, cause };
}

// One client per server instance. R2 = S3 API, region "auto", path-style URL (<account>.r2.cloudflarestorage.com/<bucket>/<key>).
let client: { client: AwsClient; objectUrl: (name: string) => string } | undefined;

/** R2 keys present. Without them (staging), image bytes are kept in Postgres (media_objects) and served by /media/<name>. */
export function r2Configured(): boolean {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_BUCKET } = process.env;
  return Boolean(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_PUBLIC_BUCKET);
}

function r2() {
  if (client) return client;
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_BUCKET } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_PUBLIC_BUCKET) throw new StorageError("R2 is not configured");
  client = {
    client: new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: "s3", region: "auto", retries: 0 }),
    objectUrl: (name: string) => `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_PUBLIC_BUCKET}/${name}`,
  };
  return client;
}

async function put(name: string, body: Buffer, contentType: string) {
  const { client, objectUrl } = r2();
  const bytes = new Uint8Array(body);
  const signed = await client.sign(objectUrl(name), {
    method: "PUT",
    body: bytes,
    headers: { "Content-Type": contentType, "Cache-Control": CACHE },
  });
  const res = await fetch(signed.url, {
    method: "PUT",
    headers: signed.headers,
    body: bytes,
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  if (res.ok) return;
  const text = await res.text().catch(() => "");
  throw new StorageError(`R2 PUT ${name} failed`, res.status, /<Code>([^<]+)<\/Code>/.exec(text)?.[1]);
}

export async function store(name: string, body: Buffer, contentType: string): Promise<string> {
  if (!r2Configured()) {
    await db.insert(mediaObjects).values({ name, contentType, data: body }).onConflictDoUpdate({ target: mediaObjects.name, set: { contentType, data: body } });
    return `/media/${name}`;
  }
  for (let attempt = 1; ; attempt++) {
    try {
      await put(name, body, contentType);
      break;
    } catch (e) {
      console.error("storage: put failed", { object: name, attempt, ...describeError(e) });
      if (attempt >= ATTEMPTS || (e instanceof StorageError && e.status === undefined)) throw e;
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
  const base = process.env.NEXT_PUBLIC_MEDIA_URL?.replace(/\/$/, "");
  return base ? `${base}/${name}` : `/media/${name}`;
}

export async function readObject(name: string): Promise<Response | null> {
  if (!MEDIA_NAME.test(name)) return null;
  if (r2Configured()) {
    const { client, objectUrl } = r2();
    const res = await client.fetch(objectUrl(name));
    if (res.ok) return res;
  }
  // Images uploaded where R2 is off (staging), or carried over by a content promotion.
  const [row] = await db.select().from(mediaObjects).where(eq(mediaObjects.name, name));
  if (row) return new Response(new Uint8Array(row.data), { headers: { "Content-Type": row.contentType } });
  // Staging has no R2 keys, and its database is a copy of production's: images uploaded on production live only in
  // production's bucket, so read them through the production site. Read-only; staging never writes or deletes there.
  if (NOINDEX && !r2Configured()) {
    const res = await fetch(`${PRODUCTION_SITE}/media/${name}`, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
    if (res?.ok) return res;
  }
  return null;
}

export async function removeObject(url: string): Promise<void> {
  const name = url.split("/").pop() ?? "";
  if (!MEDIA_NAME.test(name)) return;
  await db.delete(mediaObjects).where(eq(mediaObjects.name, name));
  if (!r2Configured()) return;
  const { client, objectUrl } = r2();
  const res = await client.fetch(objectUrl(name), { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw new Error(`R2 delete failed with status ${res.status}`);
}
