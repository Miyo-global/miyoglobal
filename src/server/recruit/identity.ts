import { and, eq, isNull, ne } from "drizzle-orm";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { db } from "../db";
import { recCandidates, recCompanyMembers, recSessions, recStaff, recTwoFactors, recUsers } from "../db/recruit-schema";
import { audit, type AuditSource } from "./audit";
import { CODE_MINUTES, recruitAuth } from "./auth";
import { isStaff, type Actor, type RecRole } from "./authz";
import { fail } from "./errors";
import { hits, limit } from "./limits";
import { sendRecruitMail } from "./mail";

export type LoginKind = "candidate" | "company" | "staff";
export const RESEND_SECONDS = 45;
const STAFF_SESSION_MS = 12 * 3600 * 1000;
const BAD_CODE = "That code is not right or has expired. Check it or ask for a new one.";

const FREE_MAIL = new Set(["gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in", "ymail.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "rediffmail.com", "zoho.com", "zohomail.in", "gmx.com", "mail.com", "yandex.com"]);
export const emailDomain = (email: string) => email.split("@")[1]?.toLowerCase() ?? "";
export const isFreeMail = (email: string) => FREE_MAIL.has(emailDomain(email));

export const normalEmail = (raw: unknown) => {
  const r = z.email().max(160).safeParse(String(raw ?? "").trim().toLowerCase());
  return r.success ? r.data : fail("INVALID", "Enter a valid email address, like name@example.com.");
};

/** `defer` runs work after the response is sent, so its duration cannot be measured from outside. */
export type RequestInfo = { headers: Headers; requestId: string; ip: string; userAgent: string; defer?: (work: () => Promise<void>) => void };
const anonymous = (info: RequestInfo, email: string, userId: string | null = null): AuditSource => ({ userId, email, role: "ANONYMOUS", requestId: info.requestId, ip: info.ip, userAgent: info.userAgent });

/** A sign-in limit that leaves one audit event when it first trips. */
async function guard(info: RequestInfo, email: string, name: string, who: string, max: number, seconds: number, message = "Too many attempts. Wait a few minutes and try again.") {
  const n = await hits(name, who, seconds);
  if (n <= max) return;
  if (n === max + 1) await audit(db, anonymous(info, email), { action: "auth.rate_limited", resource: "auth", outcome: "DENIED", metadata: { limit: name } });
  fail("RATE_LIMITED", message);
}

/**
 * Emails a one-time code. The answer never says whether an account exists or is suspended; for MIYO Desk it is the same
 * even when nothing was sent, because only invited people get mail.
 */
export async function requestCode(kind: LoginKind, rawEmail: unknown, info: RequestInfo): Promise<{ email: string }> {
  const email = normalEmail(rawEmail);
  // Counted per address and network, so a stranger cannot use up someone else's tries. The per-address ceiling is a backstop.
  const here = `${email}|${info.ip}`;
  await guard(info, email, "code-ip", info.ip, 30, 3600);
  await guard(info, email, "code-here", here, 6, 3600, "Too many codes for this address. Wait an hour and try again.");
  await guard(info, email, "code-email", email, 20, 3600, "Too many codes for this address. Wait an hour and try again.");
  if ((await hits("code-cooldown", here, RESEND_SECONDS)) > 1) fail("RATE_LIMITED", `Wait ${RESEND_SECONDS} seconds before asking for another code.`);
  if (kind === "company" && isFreeMail(email)) fail("INVALID", "Use your work email. Personal addresses such as Gmail cannot open a company account.");

  const [user] = await db
    .select({ id: recUsers.id, suspendedAt: recUsers.suspendedAt, staff: recStaff.role })
    .from(recUsers)
    .leftJoin(recStaff, eq(recStaff.userId, recUsers.id))
    .where(eq(recUsers.email, email));
  const send = !user?.suspendedAt && (kind !== "staff" || Boolean(user?.staff));
  let result = "skipped";
  const deliver = async () => {
  if (send) {
    const code = await recruitAuth().api.createVerificationOTP({ body: { email, type: "sign-in" } });
    result = await sendRecruitMail(
      email,
      "Your sign-in code",
      { preheader: `Your code expires in ${CODE_MINUTES} minutes.`, heading: "Sign in to MIYO Global", paragraphs: ["Type this code on the sign-in page."], code, codeNote: `Works once. Expires in ${CODE_MINUTES} minutes.`, alert: "Did you not ask for this? Ignore this email. MIYO will never ask you for this code." },
      `Your sign-in code is ${code}\n\nIt works once and expires in ${CODE_MINUTES} minutes. If you did not ask for it, ignore this email.`,
    );
  }
  await audit(db, anonymous(info, email, user?.id), { action: "auth.code_requested", resource: "auth", outcome: result === "sent" ? "SUCCESS" : "FAILURE", metadata: { kind, delivery: result } });
  };
  if (kind === "staff") {
    // Same answer at the same time for invited and unknown addresses: the mail goes out after the response.
    if (info.defer) info.defer(deliver);
    else await deliver();
    return { email };
  }
  await deliver();
  if (result === "blocked") fail("UNAVAILABLE", "This staging site only emails approved test addresses. Ask the MIYO team to add yours.");
  if (result === "failed") fail("UNAVAILABLE", "We could not send the code just now. Try again in a minute.");
  return { email };
}

/** Signs in with an emailed code. The tab used decides only the type of a brand-new account, never a permission. */
export async function verifyCode(kind: LoginKind, rawEmail: unknown, code: unknown, info: RequestInfo): Promise<{ role: LoginKind }> {
  const email = normalEmail(rawEmail);
  await guard(info, email, "verify-ip", info.ip, 60, 900);
  await guard(info, email, "verify-here", `${email}|${info.ip}`, 10, 900);
  await guard(info, email, "verify-email", email, 50, 900);
  const reject = async (reason: string): Promise<never> => {
    await audit(db, anonymous(info, email), { action: "auth.sign_in", resource: "auth", outcome: "FAILURE", metadata: { kind, reason } });
    return fail("UNAUTHENTICATED", BAD_CODE);
  };
  const otp = String(code ?? "").replace(/\D/g, "");
  if (otp.length !== 6) return reject("format");
  const [before] = await db.select().from(recUsers).where(eq(recUsers.email, email));
  if (before?.suspendedAt) return reject("suspended");
  if (kind === "staff" && before?.accountType !== "staff") return reject("not_staff");

  let res: { token: string; user: { id: string } };
  try {
    res = await recruitAuth().api.signInEmailOTP({ body: { email, otp }, headers: info.headers });
  } catch (e) {
    if (e instanceof APIError) return reject("code");
    throw e;
  }
  const type = await db.transaction(async (tx) => {
    if (!before?.accountType && kind !== "staff") await tx.update(recUsers).set({ accountType: kind, updatedAt: new Date() }).where(and(eq(recUsers.id, res.user.id), isNull(recUsers.accountType)));
    const [u] = await tx.select({ type: recUsers.accountType }).from(recUsers).where(eq(recUsers.id, res.user.id));
    if (u.type === "candidate") await tx.insert(recCandidates).values({ userId: res.user.id }).onConflictDoNothing();
    await audit(tx, { ...anonymous(info, email, res.user.id), role: (u.type ?? "none").toUpperCase() }, { action: before ? "auth.sign_in" : "auth.register", resource: "auth", resourceId: res.user.id, metadata: { kind } });
    return u.type;
  }).catch(async (e) => {
    // No session without its audit event.
    await db.delete(recSessions).where(eq(recSessions.token, res.token));
    throw e;
  });
  return { role: type ?? fail("UNAUTHENTICATED", BAD_CODE) };
}

export type SessionState =
  | { state: "none" }
  /** Staff who proved their email only. They can reach the authenticator step and nothing else. */
  | { state: "mfa"; userId: string; email: string; enrolled: boolean }
  | { state: "ok"; actor: Actor };

/** Reads the session and every permission from the database on each request. Nothing is trusted from the cookie but the token. */
export async function sessionState(info: RequestInfo): Promise<SessionState> {
  const s = await recruitAuth().api.getSession({ headers: info.headers });
  if (!s) return { state: "none" };
  const [row] = await db
    .select({ user: recUsers, mfaAt: recSessions.mfaAt, startedAt: recSessions.createdAt, staffRole: recStaff.role, member: recCompanyMembers, totp: recTwoFactors.verified })
    .from(recSessions)
    .innerJoin(recUsers, eq(recUsers.id, recSessions.userId))
    .leftJoin(recStaff, eq(recStaff.userId, recUsers.id))
    .leftJoin(recCompanyMembers, eq(recCompanyMembers.userId, recUsers.id))
    .leftJoin(recTwoFactors, eq(recTwoFactors.userId, recUsers.id))
    .where(eq(recSessions.id, s.session.id));
  if (!row || row.user.suspendedAt || !row.user.emailVerified || !row.user.accountType) return { state: "none" };
  const { user } = row;
  let role: RecRole;
  if (user.accountType === "staff") {
    if (!row.staffRole || Date.now() - row.startedAt.getTime() > STAFF_SESSION_MS) return { state: "none" };
    const enrolled = Boolean(user.twoFactorEnabled && row.totp);
    if (!row.mfaAt || !enrolled) return { state: "mfa", userId: user.id, email: user.email, enrolled };
    role = row.staffRole;
  } else role = user.accountType === "candidate" ? "CANDIDATE" : "COMPANY";
  return {
    state: "ok",
    actor: {
      userId: user.id, email: user.email, name: user.name || user.email, role, sessionId: s.session.id,
      company: role === "COMPANY" && row.member?.status === "ACTIVE" ? { id: row.member.companyId, memberRole: row.member.role } : null,
      requestId: info.requestId, ip: info.ip, userAgent: info.userAgent,
    },
  };
}

async function needStaffSession(info: RequestInfo) {
  const s = await sessionState(info);
  if (s.state === "mfa") return s;
  if (s.state === "ok" && isStaff(s.actor.role)) return { userId: s.actor.userId, email: s.actor.email, enrolled: true };
  return fail("UNAUTHENTICATED", "Sign in again to continue.");
}

/** First-time setup. Returns the key and recovery codes once; they are never stored in readable form or logged. */
export async function startMfa(info: RequestInfo): Promise<{ uri: string; key: string; recoveryCodes: string[] }> {
  const s = await needStaffSession(info);
  if (s.enrolled) fail("CONFLICT", "Your authenticator is already set up.");
  await limit("mfa-start", s.userId, 10, 900);
  const r = await recruitAuth().api.enableTwoFactor({ body: { method: "totp" }, headers: info.headers });
  if (r.method !== "totp") fail("UNAVAILABLE", "We could not start the setup. Try again.");
  await audit(db, { ...anonymous(info, s.email, s.userId), role: "STAFF" }, { action: "mfa.enroll_started", resource: "user", resourceId: s.userId });
  return { uri: r.totpURI, key: new URL(r.totpURI).searchParams.get("secret") ?? "", recoveryCodes: r.backupCodes };
}

/** The session the browser holds after this call. Enrolling replaces it, so the new cookie wins over the returned token. */
function sessionToken(headers: Headers, fallback: string): string {
  for (const c of headers.getSetCookie()) {
    const m = /^[^=]*session_token=([^;]+)/.exec(c);
    if (m) return decodeURIComponent(m[1]).split(".")[0];
  }
  return fallback;
}

export async function verifyMfa(rawCode: unknown, info: RequestInfo) {
  const s = await needStaffSession(info);
  const who = { ...anonymous(info, s.email, s.userId), role: "STAFF" };
  // Counts every try, right or wrong: 6 per 15 minutes per account.
  await guard(info, s.email, "mfa-verify", s.userId, 6, 900);
  const code = String(rawCode ?? "").trim();
  const totp = /^\d{6}$/.test(code.replace(/\s/g, ""));
  try {
    if (!totp && !s.enrolled) fail("UNAUTHENTICATED", BAD_CODE);
    const { headers, response } = totp
      ? await recruitAuth().api.verifyTOTP({ body: { code: code.replace(/\s/g, "") }, headers: info.headers, returnHeaders: true })
      : await recruitAuth().api.verifyBackupCode({ body: { code }, headers: info.headers, returnHeaders: true });
    const token = sessionToken(headers, response.token ?? "");
    await db.transaction(async (tx) => {
      const marked = await tx.update(recSessions).set({ mfaAt: new Date() }).where(and(eq(recSessions.token, token), eq(recSessions.userId, s.userId))).returning({ id: recSessions.id });
      if (!marked.length) fail("UNAUTHENTICATED", "Sign in again to continue.");
      await audit(tx, who, { action: s.enrolled ? "mfa.verified" : "mfa.enrolled", resource: "user", resourceId: s.userId, metadata: { method: totp ? "authenticator" : "recovery_code" } });
    });
  } catch (e) {
    if (!(e instanceof APIError) && !(e instanceof Error && e.name === "AppError")) throw e;
    await audit(db, who, { action: "mfa.verify", resource: "user", resourceId: s.userId, outcome: "FAILURE" });
    fail("UNAUTHENTICATED", BAD_CODE);
  }
}

export async function signOut(info: RequestInfo) {
  const s = await sessionState(info);
  await recruitAuth().api.signOut({ headers: info.headers });
  if (s.state === "ok") await audit(db, s.actor, { action: "auth.sign_out", resource: "auth", resourceId: s.actor.userId });
}

/** Ends every session of the signed-in person, or all but this one. */
export async function signOutEverywhere(actor: Actor, keepCurrent = false) {
  await db.transaction(async (tx) => {
    const gone = await tx.delete(recSessions).where(keepCurrent ? and(eq(recSessions.userId, actor.userId), ne(recSessions.id, actor.sessionId)) : eq(recSessions.userId, actor.userId)).returning({ id: recSessions.id });
    await audit(tx, actor, { action: "session.revoke_all", resource: "user", resourceId: actor.userId, metadata: { count: gone.length, keptCurrent: keepCurrent } });
  });
}

const HOME: Record<RecRole, string> = { SUPERADMIN: "/miyodesk/dashboard", ADMIN: "/miyodesk/dashboard", MANAGER: "/miyodesk/dashboard", CANDIDATE: "/candidate/dashboard", COMPANY: "/company/dashboard" };
const AREA: Record<RecRole, RegExp> = { SUPERADMIN: /^\/miyodesk(\/|\?|$)/, ADMIN: /^\/miyodesk(\/|\?|$)/, MANAGER: /^\/miyodesk(\/|\?|$)/, CANDIDATE: /^\/(candidate|apply)(\/|\?|#|$)/, COMPANY: /^\/company(\/|\?|$)/ };
export const homeFor = (role: RecRole) => HOME[role];

/** Where to go after sign-in: only a path on this site, inside the person's own area. */
export function safeNext(next: unknown, role: RecRole): string {
  if (typeof next !== "string" || next.length > 500 || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f]/.test(next) || next.includes("/../")) return HOME[role];
  return AREA[role].test(next) ? next : HOME[role];
}
