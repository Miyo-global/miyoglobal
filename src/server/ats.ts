import "server-only";
import { createHmac } from "node:crypto";
import type { JobsResult } from "./jobs";

/**
 * Staging-only link to the ATS. With ATS_URL unset (production) nothing here runs and the site behaves as before.
 * Never log candidate data or the secret: only statuses.
 */
export const atsLinked = () => Boolean(process.env.ATS_URL);
const base = () => (process.env.ATS_URL ?? "").replace(/\/+$/, "");

export async function atsJobs(): Promise<JobsResult> {
  try {
    const upstream = await fetch(`${base()}/api/site/jobs`, { signal: AbortSignal.timeout(20000), next: { revalidate: 300 } });
    if (!upstream.ok) return { ok: false, status: 502, message: `upstream returned status ${upstream.status}` };
    return { ok: true, data: await upstream.json() };
  } catch (e) {
    const message = e instanceof Error && e.name === "TimeoutError" ? "upstream did not respond in time" : "upstream fetch failed";
    return { ok: false, status: 502, message };
  }
}

/** Hex HMAC-SHA256 of `${timestamp}.${rawBody}`, as the ATS verifies it. */
export const signAts = (secret: string, timestamp: string, rawBody: string) => createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");

export type AtsIntake = {
  kind: "apply" | "register" | "referral";
  submissionId: string;
  candidate: { fullName: string; email: string; phone?: string; location?: string; note?: string };
  jobRef?: string;
  referrer?: { name: string; email: string; phone?: string };
  cv: { fileName: string; mimeType: string; base64: string };
};

export type AtsReply = { status: number; ok: boolean; error?: string };

/** POSTs a signed submission. status 0 means the ATS could not be reached. */
export async function sendToAts(payload: AtsIntake): Promise<AtsReply> {
  const secret = process.env.ATS_SITE_SECRET;
  if (!secret) {
    console.error("ats: ATS_SITE_SECRET is not set");
    return { status: 0, ok: false };
  }
  const raw = JSON.stringify(payload);
  const ts = String(Math.floor(Date.now() / 1000));
  const res = await fetch(`${base()}/api/site/intake`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-site-timestamp": ts, "x-site-signature": signAts(secret, ts, raw) },
    body: raw,
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  }).catch(() => null);
  if (!res) {
    console.error("ats: intake unreachable");
    return { status: 0, ok: false };
  }
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: unknown } | null;
  if (!res.ok) console.error("ats: intake returned", res.status);
  return { status: res.status, ok: res.ok && data?.ok === true, error: typeof data?.error === "string" ? data.error : undefined };
}

/** 409 (already applied) and 410 (role closed) carry a message meant for the candidate; anything else is generic. */
export const atsUserError = (r: AtsReply) => ((r.status === 409 || r.status === 410) && r.error ? r.error : null);
