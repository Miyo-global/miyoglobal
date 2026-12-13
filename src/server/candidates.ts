import "server-only";
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { and, count, desc, eq, gt, isNull, lt, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type {
  ApplicationRow,
  Me,
  PortalDocument,
  Profile,
  Referral,
} from "@/lib/portal";
import { db } from "./db";
import {
  candidateApplications,
  candidateDocuments,
  candidateLoginCodes,
  candidateReferrals,
  candidateSessions,
  candidates,
} from "./db/schema";
import { brandedEmailHtml } from "./email-template";
import { sendMail } from "./mail";
import { SITE_URL } from "@/lib/seo";

/**
 * Candidate accounts kept by the site itself (no ATS). Staging only: CANDIDATE_PORTAL=true turns on the portal,
 * careers pages and sign-in; elsewhere they are the branded 404. Never log candidate data or tokens.
 */
export const portalEnabled = () => process.env.CANDIDATE_PORTAL === "true";

export const CANDIDATE_COOKIE = "mg_candidate";
const SESSION_DAYS = 30;
const CODE_MINUTES = 15;
const MAX_CODE_ATTEMPTS = 5;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("base64url");
export const normEmail = (e: string) => e.trim().toLowerCase();

/* ---------- sessions ---------- */

type Session = { token: string; expiresAt: Date };

async function startSession(candidateId: string): Promise<Session> {
  const t = token();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db
    .insert(candidateSessions)
    .values({ tokenHash: sha(t), candidateId, expiresAt });
  await db
    .update(candidates)
    .set({ lastActiveAt: new Date() })
    .where(eq(candidates.id, candidateId));
  await db
    .delete(candidateSessions)
    .where(lt(candidateSessions.expiresAt, new Date()));
  return { token: t, expiresAt };
}

export const cookieOptions = (expires: Date) => ({
  httpOnly: true,
  secure: true,
  sameSite: "lax" as const,
  path: "/",
  expires,
});

export async function setCandidateCookie(s: Session) {
  (await cookies()).set(CANDIDATE_COOKIE, s.token, cookieOptions(s.expiresAt));
}

export async function endSession() {
  const jar = await cookies();
  const t = jar.get(CANDIDATE_COOKIE)?.value;
  if (t)
    await db
      .delete(candidateSessions)
      .where(eq(candidateSessions.tokenHash, sha(t)));
  jar.delete(CANDIDATE_COOKIE);
}

/** The signed-in candidate's id, or null. Cached per request. */
export const currentCandidateId = cache(async (): Promise<string | null> => {
  if (!portalEnabled()) return null;
  const t = (await cookies()).get(CANDIDATE_COOKIE)?.value;
  if (!t) return null;
  const [row] = await db
    .select({ id: candidateSessions.candidateId })
    .from(candidateSessions)
    .where(
      and(
        eq(candidateSessions.tokenHash, sha(t)),
        gt(candidateSessions.expiresAt, new Date()),
      ),
    );
  return row?.id ?? null;
});

/** Portal pages: the signed-in candidate's id, or a redirect to /candidate/login. */
export async function requireCandidate(): Promise<string> {
  const id = await currentCandidateId();
  if (!id) redirect("/candidate/login");
  return id;
}

/* ---------- accounts ---------- */

/** Finds or creates the account for a verified email. `isNew` sends first-time candidates to onboarding. */
async function accountFor(
  email: string,
  fullName?: string,
): Promise<{ id: string; isNew: boolean }> {
  const e = normEmail(email);
  const [found] = await db
    .select({ id: candidates.id })
    .from(candidates)
    .where(eq(candidates.email, e));
  if (found) return { id: found.id, isNew: false };
  const id = randomUUID();
  const [made] = await db
    .insert(candidates)
    .values({ id, email: e, fullName: fullName?.trim() || e.split("@")[0] })
    .onConflictDoNothing()
    .returning({ id: candidates.id });
  if (made) return { id: made.id, isNew: true };
  const [again] = await db
    .select({ id: candidates.id })
    .from(candidates)
    .where(eq(candidates.email, e));
  return { id: again.id, isNew: false };
}

export async function signInWithGoogle(email: string, fullName: string) {
  const a = await accountFor(email, fullName);
  return { ...(await startSession(a.id)), isNew: a.isNew };
}

/* ---------- email sign-in: one email with a link and a 6-digit code ---------- */

export type StartResult =
  | { ok: true }
  | { ok: false; status: 429 | 503 | 500; error?: string };

export async function startEmailSignIn(
  email: string,
  linkBase: string,
  next?: string,
): Promise<StartResult> {
  const e = normEmail(email);
  const since = new Date(Date.now() - CODE_MINUTES * 6e4);
  const [{ n }] = await db
    .select({ n: count() })
    .from(candidateLoginCodes)
    .where(
      and(
        eq(candidateLoginCodes.email, e),
        gt(candidateLoginCodes.createdAt, since),
      ),
    );
  if (n >= 5)
    return {
      ok: false,
      status: 429,
      error:
        "Too many sign-in emails. Please wait a few minutes and try again.",
    };

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const link = token();
  await db.insert(candidateLoginCodes).values({
    id: randomUUID(),
    email: e,
    codeHash: sha(`${e}:${code}`),
    linkHash: sha(link),
    expiresAt: new Date(Date.now() + CODE_MINUTES * 6e4),
  });
  await db
    .delete(candidateLoginCodes)
    .where(lt(candidateLoginCodes.expiresAt, new Date(Date.now() - 864e5)));

  const url = `${linkBase}?token=${encodeURIComponent(link)}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
  const sent = await sendMail({
    to: e,
    subject: `Your MIYO Global sign-in code: ${code}`,
    text: `Hi,\n\nUse this code to sign in to the MIYO Global candidate portal:\n\n    ${code}\n\nOr sign in with this link:\n${url}\n\nThe code and link expire in ${CODE_MINUTES} minutes and work once. If you did not ask to sign in, you can ignore this email; nobody can sign in without the code.\n\nMIYO Global\n`,
    html: brandedEmailHtml({
      origin: new URL(linkBase).origin,
      preheader: `Your sign-in code is ${code}. It expires in ${CODE_MINUTES} minutes.`,
      heading: "Sign in to your MIYO Global account",
      paragraphs: ["Hi,", "Enter this code on the sign-in page to continue to the candidate portal."],
      code,
      button: { label: "Sign in to MIYO Global", url },
      note: `The code and button expire in ${CODE_MINUTES} minutes and work once. If you did not ask to sign in, you can ignore this email; nobody can sign in without the code.`,
    }),
  });
  if (!sent) return { ok: false, status: 503 };
  return { ok: true };
}

export type VerifyResult = (Session & { isNew: boolean }) | { error: string };
const EXPIRED = "That code is wrong or has expired. Request a new one.";

/** Trades a 6-digit code (with its email) or a one-time link token for a session. */
export async function verifyEmailSignIn(
  input: { email: string; code: string } | { token: string },
): Promise<VerifyResult> {
  const now = new Date();
  const live = and(
    isNull(candidateLoginCodes.usedAt),
    gt(candidateLoginCodes.expiresAt, now),
  );
  let row:
    | { id: string; email: string; attempts: number; codeHash: string }
    | undefined;
  if ("token" in input) {
    [row] = await db
      .select({
        id: candidateLoginCodes.id,
        email: candidateLoginCodes.email,
        attempts: candidateLoginCodes.attempts,
        codeHash: candidateLoginCodes.codeHash,
      })
      .from(candidateLoginCodes)
      .where(and(eq(candidateLoginCodes.linkHash, sha(input.token)), live));
    if (!row)
      return { error: "That sign-in link has expired or was already used." };
  } else {
    const e = normEmail(input.email);
    [row] = await db
      .select({
        id: candidateLoginCodes.id,
        email: candidateLoginCodes.email,
        attempts: candidateLoginCodes.attempts,
        codeHash: candidateLoginCodes.codeHash,
      })
      .from(candidateLoginCodes)
      .where(and(eq(candidateLoginCodes.email, e), live))
      .orderBy(desc(candidateLoginCodes.createdAt))
      .limit(1);
    if (!row || row.attempts >= MAX_CODE_ATTEMPTS) return { error: EXPIRED };
    if (row.codeHash !== sha(`${e}:${input.code}`)) {
      await db
        .update(candidateLoginCodes)
        .set({ attempts: row.attempts + 1 })
        .where(eq(candidateLoginCodes.id, row.id));
      return { error: EXPIRED };
    }
  }
  const used = await db
    .update(candidateLoginCodes)
    .set({ usedAt: now })
    .where(
      and(
        eq(candidateLoginCodes.id, row.id),
        isNull(candidateLoginCodes.usedAt),
      ),
    )
    .returning({ id: candidateLoginCodes.id });
  if (!used.length) return { error: EXPIRED };
  // Every other open code for this email stops working too.
  await db
    .update(candidateLoginCodes)
    .set({ usedAt: now })
    .where(
      and(
        eq(candidateLoginCodes.email, row.email),
        isNull(candidateLoginCodes.usedAt),
      ),
    );
  const a = await accountFor(row.email);
  return { ...(await startSession(a.id)), isNew: a.isNew };
}

/* ---------- portal data ---------- */

const PROFILE_FIELDS = [
  "phone",
  "currentTitle",
  "experienceYears",
  "noticePeriodDays",
  "location",
  "expectedCtc",
  "linkedinUrl",
  "qualification",
  "university",
  "graduationYear",
] as const;

/** Share of profile fields filled in, counting a CV as one of them. */
function completion(p: Profile, hasCv: boolean) {
  const filled =
    PROFILE_FIELDS.filter((k) => p[k] !== null && p[k] !== "").length +
    (p.skills.length ? 1 : 0) +
    (hasCv ? 1 : 0) +
    1;
  return Math.round((filled / (PROFILE_FIELDS.length + 3)) * 100);
}

async function loadProfile(
  id: string,
): Promise<{ profile: Profile; lastActiveAt: Date | null } | null> {
  const [c] = await db.select().from(candidates).where(eq(candidates.id, id));
  if (!c) return null;
  const { id: _id, createdAt: _c, lastActiveAt, consentAt, ...rest } = c;
  return {
    profile: { ...rest, consentAt: consentAt?.toISOString() ?? null },
    lastActiveAt,
  };
}

export async function listDocuments(
  candidateId: string,
): Promise<PortalDocument[]> {
  const rows = await db
    .select({
      id: candidateDocuments.id,
      name: candidateDocuments.fileName,
      kind: candidateDocuments.kind,
      at: candidateDocuments.createdAt,
    })
    .from(candidateDocuments)
    .where(
      and(
        eq(candidateDocuments.candidateId, candidateId),
        ne(candidateDocuments.kind, "referral_cv"),
      ),
    )
    .orderBy(desc(candidateDocuments.createdAt));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind,
    uploadedAt: r.at.toISOString(),
    status: "Uploaded",
  }));
}

/** Everything the dashboard and portal header show, for the signed-in candidate. */
export const getMe = cache(async (): Promise<Me> => {
  const id = await requireCandidate();
  const p = await loadProfile(id);
  if (!p) {
    await endSession();
    redirect("/candidate/login");
  }
  const [apps, refs, docs] = await Promise.all([
    db
      .select()
      .from(candidateApplications)
      .where(eq(candidateApplications.candidateId, id))
      .orderBy(desc(candidateApplications.createdAt)),
    db
      .select({ n: count() })
      .from(candidateReferrals)
      .where(eq(candidateReferrals.referrerId, id)),
    listDocuments(id),
  ]);
  const applications: ApplicationRow[] = apps.map((a) => ({
    id: a.id,
    code: a.code,
    ref: a.jobRef,
    title: a.jobTitle,
    appliedAt: a.createdAt.toISOString(),
    status: "under_review",
    statusLabel: "Submitted",
    updatedAt: a.createdAt.toISOString(),
  }));
  return {
    profile: p.profile,
    completion: completion(
      p.profile,
      docs.some((d) => d.kind === "cv"),
    ),
    lastActiveAt: p.lastActiveAt?.toISOString() ?? null,
    stats: {
      total: apps.length,
      underReview: apps.length,
      shortlisted: 0,
      interviews: 0,
      offers: 0,
      closed: 0,
    },
    referralCount: refs[0]?.n ?? 0,
    documentCount: docs.length,
    applications,
    interviews: [],
    notifications: [],
  };
});

/** The signed-in candidate's profile, or null (used to prefill forms; never redirects). */
export async function signedInProfile(): Promise<Profile | null> {
  const id = await currentCandidateId();
  return id ? ((await loadProfile(id))?.profile ?? null) : null;
}

/** With the portal on (staging), applying and referring need a signed-in candidate. */
export const needsSignIn = async () =>
  portalEnabled() && !(await currentCandidateId());

export type ProfileUpdate = Omit<Profile, "email" | "consentAt"> & {
  consentAt?: Date;
};

export async function updateProfile(id: string, p: ProfileUpdate) {
  await db.update(candidates).set(p).where(eq(candidates.id, id));
}

export async function addDocument(
  candidateId: string,
  d: { kind: string; fileName: string; mimeType: string; bytes: Uint8Array },
) {
  const id = randomUUID();
  await db
    .insert(candidateDocuments)
    .values({
      id,
      candidateId,
      kind: d.kind,
      fileName: d.fileName.slice(0, 120),
      mimeType: d.mimeType,
      data: Buffer.from(d.bytes),
    });
  return id;
}

/** One of the candidate's own documents, or null when it is not theirs. */
export async function getDocument(candidateId: string, id: string) {
  const [d] = await db
    .select()
    .from(candidateDocuments)
    .where(
      and(
        eq(candidateDocuments.id, id),
        eq(candidateDocuments.candidateId, candidateId),
      ),
    );
  return d ?? null;
}

export async function listReferrals(candidateId: string): Promise<Referral[]> {
  const rows = await db
    .select()
    .from(candidateReferrals)
    .where(eq(candidateReferrals.referrerId, candidateId))
    .orderBy(desc(candidateReferrals.createdAt));
  return rows.map((r) => ({
    id: r.id,
    candidate: r.candidateName,
    ref: r.jobRef,
    title: r.jobTitle,
    referredAt: r.createdAt.toISOString(),
    status: "under_review",
    statusLabel: "Submitted",
  }));
}

const appCode = () =>
  `APP-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;

export type ApplicationInput = {
  candidateId: string;
  job: { ref: string; title: string };
  details: Record<string, unknown>;
  /** A new CV upload, or the id of a CV already on the candidate's profile (one-click apply). */
  cv: { fileName: string; mimeType: string; bytes: Uint8Array } | { documentId: string };
};

/** Roles the candidate already applied to, keyed by job reference, with the application ID. */
export async function appliedJobs(candidateId: string): Promise<Record<string, string>> {
  const rows = await db
    .select({ ref: candidateApplications.jobRef, code: candidateApplications.code })
    .from(candidateApplications)
    .where(eq(candidateApplications.candidateId, candidateId));
  return Object.fromEntries(rows.map((r) => [r.ref, r.code]));
}

/** The candidate's most recent CV on file (uploaded on the profile or with an application), or null. */
export async function latestCv(candidateId: string): Promise<{ id: string; name: string; uploadedAt: string } | null> {
  const [d] = await db
    .select({ id: candidateDocuments.id, name: candidateDocuments.fileName, at: candidateDocuments.createdAt })
    .from(candidateDocuments)
    .where(and(eq(candidateDocuments.candidateId, candidateId), eq(candidateDocuments.kind, "cv")))
    .orderBy(desc(candidateDocuments.createdAt))
    .limit(1);
  return d ? { id: d.id, name: d.name, uploadedAt: d.at.toISOString() } : null;
}

/** Stores an application with its CV. `duplicate` when the candidate already applied to this role. */
export async function createApplication(
  a: ApplicationInput,
): Promise<{ ok: true; code: string } | { ok: false; duplicate: true }> {
  const [dup] = await db
    .select({ id: candidateApplications.id })
    .from(candidateApplications)
    .where(
      and(
        eq(candidateApplications.candidateId, a.candidateId),
        eq(candidateApplications.jobRef, a.job.ref),
      ),
    );
  if (dup) return { ok: false, duplicate: true };
  let documentId: string;
  if ("documentId" in a.cv) {
    const own = await getDocument(a.candidateId, a.cv.documentId);
    if (!own || own.kind !== "cv") throw new Error("cv not found");
    documentId = own.id;
  } else documentId = await addDocument(a.candidateId, { kind: "cv", ...a.cv });
  const code = appCode();
  const made = await db
    .insert(candidateApplications)
    .values({
      id: randomUUID(),
      code,
      candidateId: a.candidateId,
      jobRef: a.job.ref,
      jobTitle: a.job.title.slice(0, 200),
      details: a.details,
      documentId,
    })
    .onConflictDoNothing()
    .returning({ id: candidateApplications.id });
  if (!made.length) return { ok: false, duplicate: true };
  const [c] = await db.select({ email: candidates.email, name: candidates.fullName }).from(candidates).where(eq(candidates.id, a.candidateId));
  if (c) {
    const first = c.name.split(" ")[0] || "there";
    await sendMail({
      to: c.email,
      subject: `Application received: ${a.job.title} (${a.job.ref})`,
      text: `Hi ${first},\n\nThanks for applying for ${a.job.title} (${a.job.ref}) at MIYO Global. Your application ID is ${code}.\n\nOur recruitment team reviews every application. If your profile fits, a recruiter will contact you by email or phone. You can see your applications any time in the candidate portal:\n${SITE_URL}/candidate\n\nMIYO Global\n`,
      html: brandedEmailHtml({
        origin: SITE_URL,
        preheader: `We received your application for ${a.job.title}. Application ID ${code}.`,
        heading: "We received your application",
        paragraphs: [`Hi ${first},`, `Thanks for applying for ${a.job.title} at MIYO Global. Our recruitment team reviews every application. If your profile fits, a recruiter will contact you by email or phone.`],
        facts: [
          ["Application ID", code],
          ["Role", a.job.title],
          ["Job reference", a.job.ref],
          ["Status", "Submitted"],
        ],
        button: { label: "View my applications", url: `${SITE_URL}/candidate` },
      }),
    }).catch(() => false);
  }
  return { ok: true, code };
}

export async function createReferral(r: {
  referrerId: string;
  candidate: { name: string; email: string; phone: string };
  job: { ref: string; title: string };
  cv: { fileName: string; mimeType: string; bytes: Uint8Array };
}) {
  const documentId = await addDocument(r.referrerId, {
    kind: "referral_cv",
    ...r.cv,
  });
  await db.insert(candidateReferrals).values({
    id: randomUUID(),
    referrerId: r.referrerId,
    candidateName: r.candidate.name,
    candidateEmail: normEmail(r.candidate.email),
    candidatePhone: r.candidate.phone || null,
    jobRef: r.job.ref,
    jobTitle: r.job.title.slice(0, 200),
    documentId,
  });
}
