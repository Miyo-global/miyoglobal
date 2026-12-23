import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { recRateLimits } from "../db/recruit-schema";
import type { Q } from "./audit";
import { fail } from "./errors";

export const sha256 = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex");

/** Atomic fixed-window counter: concurrent requests cannot both take the last slot. */
export async function hits(name: string, who: string, seconds: number, q: Q = db): Promise<number> {
  const key = `${name}:${sha256(who.toLowerCase()).slice(0, 32)}`;
  const reset = sql`now() + make_interval(secs => ${seconds})`;
  const [row] = await q
    .insert(recRateLimits)
    .values({ key, count: 1, resetAt: reset })
    .onConflictDoUpdate({
      target: recRateLimits.key,
      set: {
        count: sql`case when ${recRateLimits.resetAt} <= now() then 1 else ${recRateLimits.count} + 1 end`,
        resetAt: sql`case when ${recRateLimits.resetAt} <= now() then ${reset} else ${recRateLimits.resetAt} end`,
      },
    })
    .returning({ count: recRateLimits.count });
  return row.count;
}

export const hit = async (name: string, who: string, max: number, seconds: number) => (await hits(name, who, seconds)) <= max;

export async function limit(name: string, who: string, max: number, seconds: number, message = "Too many attempts. Wait a few minutes and try again.") {
  if (!(await hit(name, who, max, seconds))) fail("RATE_LIMITED", message);
}
