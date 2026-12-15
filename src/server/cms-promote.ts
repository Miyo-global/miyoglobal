import "server-only";
import { Pool } from "pg";
import { diffContent, promoteContent, sameDatabase, targetReady, type DiffRow, type PromoteResult } from "./cms-promote-core";
import { readObject } from "./storage";

/**
 * Staging -> production promotion of Site content. Off unless the staging project sets:
 *   CMS_PROMOTE_ENABLED=true
 *   CMS_PROMOTE_TARGET_DATABASE_URL=<production DATABASE_URL>
 *   CMS_PROMOTE_TARGET_SITE_URL=https://www.miyoglobal.com   (so production pages refresh right away)
 *   CMS_REVALIDATE_SECRET=<same value on both projects>
 * Optional CMS_PROMOTE_MODE=auto also promotes each section the moment it is published on staging.
 */
export type PromotionConfig =
  | { enabled: false; reason: string }
  | { enabled: true; mode: "manual" | "auto"; targetSiteUrl: string | null };

export function promotionConfig(): PromotionConfig {
  const target = process.env.CMS_PROMOTE_TARGET_DATABASE_URL;
  if (process.env.CMS_PROMOTE_ENABLED !== "true") return { enabled: false, reason: "Promotion to production is switched off. It is turned on only when production launch is approved." };
  if (!target) return { enabled: false, reason: "No production database is configured for promotion (CMS_PROMOTE_TARGET_DATABASE_URL)." };
  if (process.env.DATABASE_URL && sameDatabase(process.env.DATABASE_URL, target)) return { enabled: false, reason: "The promotion target is this site's own database." };
  return { enabled: true, mode: process.env.CMS_PROMOTE_MODE === "auto" ? "auto" : "manual", targetSiteUrl: process.env.CMS_PROMOTE_TARGET_SITE_URL?.replace(/\/$/, "") ?? null };
}

let source: Pool | undefined;
let target: Pool | undefined;
function pools() {
  source ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  target ??= new Pool({ connectionString: process.env.CMS_PROMOTE_TARGET_DATABASE_URL, max: 2 });
  return { source, target };
}

export async function promotionDiff(): Promise<{ rows: DiffRow[] } | { error: string }> {
  const cfg = promotionConfig();
  if (!cfg.enabled) return { error: cfg.reason };
  const { source, target } = pools();
  try {
    const problem = await targetReady(target);
    if (problem) return { error: problem };
    return { rows: await diffContent(source, target) };
  } catch (e) {
    console.error("cms-promote: diff failed", { message: e instanceof Error ? e.message : String(e) });
    return { error: "Could not reach the production database." };
  }
}

async function revalidateTarget(siteUrl: string | null) {
  const secret = process.env.CMS_REVALIDATE_SECRET;
  if (!siteUrl || !secret) return false;
  const res = await fetch(`${siteUrl}/api/cms/revalidate`, { method: "POST", headers: { "x-cms-secret": secret }, signal: AbortSignal.timeout(10_000) }).catch(() => null);
  return !!res?.ok;
}

export async function promote(keys: string[] | undefined, actor: string): Promise<PromoteResult & { refreshed: boolean }> {
  const cfg = promotionConfig();
  if (!cfg.enabled) throw new Error(cfg.reason);
  const { source, target } = pools();
  const result = await promoteContent(source, target, {
    keys,
    actor,
    readImage: async (name) => {
      const res = await readObject(name).catch(() => null);
      return res ? { data: Buffer.from(await res.arrayBuffer()), contentType: res.headers.get("Content-Type") ?? "image/webp" } : null;
    },
  });
  return { ...result, refreshed: await revalidateTarget(cfg.targetSiteUrl) };
}

/** Called after a publish on staging. Promotes that one section when CMS_PROMOTE_MODE=auto; never throws. */
export async function autoPromote(key: string, actor: string): Promise<void> {
  const cfg = promotionConfig();
  if (!cfg.enabled || cfg.mode !== "auto") return;
  await promote([key], actor).catch((e) => console.error("cms-promote: auto promotion failed", { key, message: e instanceof Error ? e.message : String(e) }));
}
