"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/server/audit";
import { CmsError, discardDraft, publish, resetToDefaults, restoreRevision, saveDraft } from "@/server/cms";
import { autoPromote, promote } from "@/server/cms-promote";
import { requireStaff } from "@/server/guards";

export type CmsResult = { ok: true; message?: string } | { ok: false; error: string; issues?: { path: string; message: string }[] };

function parseJson(raw: string): unknown {
  try {
    return typeof raw === "string" && raw.length < 500_000 ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

async function run(fn: () => Promise<string | void>): Promise<CmsResult> {
  try {
    const message = await fn();
    revalidatePath("/studio/content", "layout");
    return { ok: true, ...(message ? { message } : {}) };
  } catch (e) {
    if (e instanceof CmsError) return { ok: false, error: e.message, issues: e.issues };
    console.error("cms: action failed", { message: e instanceof Error ? e.message : String(e) });
    return { ok: false, error: "Something went wrong. Nothing was changed. Try again." };
  }
}

export async function saveDraftAction(key: string, rawJson: string): Promise<CmsResult> {
  const me = await requireStaff("editContent");
  return run(async () => {
    await saveDraft(key, parseJson(rawJson), me.id);
    await audit(me.id, "cms.draft", key);
    return "Draft saved. It is not live yet.";
  });
}

export async function publishAction(key: string, rawJson: string): Promise<CmsResult> {
  const me = await requireStaff("publishContent");
  return run(async () => {
    await publish(key, me.id, parseJson(rawJson));
    await audit(me.id, "cms.publish", key);
    await autoPromote(key, me.email);
    return "Published. The site updates within a few seconds.";
  });
}

export async function discardDraftAction(key: string): Promise<CmsResult> {
  const me = await requireStaff("editContent");
  return run(async () => {
    await discardDraft(key, me.id);
    await audit(me.id, "cms.discard", key);
    return "Draft discarded";
  });
}

export async function resetAction(key: string): Promise<CmsResult> {
  const me = await requireStaff("publishContent");
  return run(async () => {
    await resetToDefaults(key, me.id);
    await audit(me.id, "cms.reset", key);
    await autoPromote(key, me.email);
    return "The original wording is live again";
  });
}

export async function restoreAction(id: number): Promise<CmsResult> {
  const me = await requireStaff("editContent");
  return run(async () => {
    const key = await restoreRevision(id, me.id);
    await audit(me.id, "cms.restore", `${key}#${id}`);
    return "That version is loaded as a draft. Review it, then publish.";
  });
}

export async function promoteAction(keys: string[]): Promise<CmsResult> {
  const me = await requireStaff("promoteContent");
  if (!Array.isArray(keys) || keys.some((k) => typeof k !== "string")) return { ok: false, error: "Invalid request" };
  try {
    const res = await promote(keys.length ? keys : undefined, me.email);
    await audit(me.id, "cms.promote", res.promoted.join(","));
    revalidatePath("/studio/content/promote");
    return {
      ok: true,
      message: `Promoted ${res.promoted.length} section${res.promoted.length === 1 ? "" : "s"} and ${res.images} image file${res.images === 1 ? "" : "s"}.${res.refreshed ? " Production pages refreshed." : " Production pages refresh within the hour (no refresh link is configured)."}`,
    };
  } catch (e) {
    console.error("cms: promotion failed", { message: e instanceof Error ? e.message : String(e) });
    return { ok: false, error: e instanceof Error ? e.message : "Promotion failed. Nothing was changed on production." };
  }
}
