import "server-only";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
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
  candidate: {
    fullName: string;
    email: string;
    phone?: string;
    location?: string;
    note?: string;
    experienceYears?: number;
    expectedCtc?: string;
    noticePeriodDays?: number;
    linkedinUrl?: string;
  };
  jobRef?: string;
  referrer?: { name: string; email: string; phone?: string };
  screeningAnswers?: { id: string; answer: string }[];
  cv: { fileName: string; mimeType: string; base64: string };
};

export type AtsReply = { status: number; ok: boolean; error?: string; applicationCode?: string };

type Method = "GET" | "POST" | "PATCH";
type CallOpts = { method?: Method; body?: unknown; session?: string };

/** Signed request to the ATS (GET signs an empty body). null when the secret is missing or the ATS cannot be reached. */
export async function atsFetch(path: string, { method = "GET", body, session }: CallOpts = {}): Promise<Response | null> {
  const secret = process.env.ATS_SITE_SECRET;
  if (!secret) {
    console.error("ats: ATS_SITE_SECRET is not set");
    return null;
  }
  const raw = body === undefined ? "" : JSON.stringify(body);
  const ts = String(Math.floor(Date.now() / 1000));
  const res = await fetch(`${base()}${path}`, {
    method,
    headers: {
      ...(raw ? { "content-type": "application/json" } : {}),
      "x-site-timestamp": ts,
      "x-site-signature": signAts(secret, ts, raw),
      ...(session ? { "x-candidate-session": session } : {}),
    },
    body: raw || undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  }).catch(() => null);
  if (!res) console.error("ats: unreachable", path.split("/").slice(0, 4).join("/"));
  return res;
}

export type AtsResult<T> = { status: number; data: T | null; error?: string };

/** JSON call; status 0 means unreachable. `error` is the ATS's `{ error }` text on a 4xx/5xx. */
export async function atsJson<T>(path: string, opts: CallOpts = {}): Promise<AtsResult<T>> {
  const res = await atsFetch(path, opts);
  if (!res) return { status: 0, data: null };
  const data = (await res.json().catch(() => null)) as (T & { error?: unknown }) | null;
  if (!res.ok) return { status: res.status, data: null, error: typeof data?.error === "string" ? data.error : undefined };
  return { status: res.status, data };
}

/** POSTs a signed submission, attached to the signed-in candidate when a session is given. status 0 means the ATS could not be reached. */
export async function sendToAts(payload: AtsIntake, session?: string): Promise<AtsReply> {
  const res = await atsFetch("/api/site/intake", { method: "POST", body: payload, session });
  if (!res) return { status: 0, ok: false };
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: unknown; applicationCode?: unknown } | null;
  if (!res.ok) console.error("ats: intake returned", res.status);
  return {
    status: res.status,
    ok: res.ok && data?.ok === true,
    error: typeof data?.error === "string" ? data.error : undefined,
    applicationCode: typeof data?.applicationCode === "string" ? data.applicationCode : undefined,
  };
}

/** 409 (already applied) and 410 (role closed) carry a message meant for the candidate; anything else is generic. */
export const atsUserError = (r: AtsReply) => ((r.status === 409 || r.status === 410) && r.error ? r.error : null);

/** Full public detail of one published role (unsigned); null when unpublished or unreachable. */
export async function atsJob(ref: string): Promise<AtsJobDetail | null> {
  try {
    const res = await fetch(`${base()}/api/site/jobs/${encodeURIComponent(ref)}`, { signal: AbortSignal.timeout(20000), next: { revalidate: 300 } });
    if (!res.ok) return null;
    return ((await res.json()) as { job?: AtsJobDetail }).job ?? null;
  } catch {
    return null;
  }
}

export type ScreeningQuestion = { id: string; question: string; kind: "text" | "number" | "yesno"; required: boolean };
export type AtsJobDetail = {
  ref: string;
  title: string;
  department: string | null;
  city: string | null;
  country: string | null;
  workMode: string | null;
  contractType: string | null;
  level: string | null;
  expMin: number | null;
  expMax: number | null;
  postedAt: string | null;
  deadline: string | null;
  description: string | null;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  screeningQuestions: ScreeningQuestion[];
};

/* Candidate session: an opaque ATS token in an httpOnly cookie, set and cleared only by server actions. */
export const CANDIDATE_COOKIE = "mg_candidate";

export async function candidateSession(): Promise<string | undefined> {
  return (await cookies()).get(CANDIDATE_COOKIE)?.value;
}

export async function setCandidateSession(session: string, expiresAt: string) {
  (await cookies()).set(CANDIDATE_COOKIE, session, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: new Date(expiresAt) });
}

export async function clearCandidateSession() {
  (await cookies()).delete(CANDIDATE_COOKIE);
}

/** Candidate-authenticated ATS call. No session, or a 401 from the ATS, sends the visitor to /candidate/login. */
export async function portal<T>(path: string, opts: Omit<CallOpts, "session"> = {}): Promise<AtsResult<T>> {
  const session = await candidateSession();
  if (!session) redirect("/candidate/login");
  const r = await atsJson<T>(path, { ...opts, session });
  if (r.status === 401) redirect("/candidate/login");
  return r;
}
