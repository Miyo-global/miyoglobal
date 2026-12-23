import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { SITE_URL } from "@/lib/seo";
import { db } from "../db";
import { recJobAssignments, recJobs, recRequirements, recSessions, recStaff, recStaffInvitations, recTwoFactors, recUsers, type StaffRole } from "../db/recruit-schema";
import { audit, type AuditSource, type Tx } from "./audit";
import { need, type Actor } from "./authz";
import { fail } from "./errors";
import { normalEmail, type RequestInfo } from "./identity";
import { limit, sha256 } from "./limits";
import { sendRecruitMail } from "./mail";

const INVITE_HOURS = 72;
/** Superadmin is created only by the bootstrap script, never from the site. */
export const ASSIGNABLE_ROLES = ["ADMIN", "MANAGER"] as const;
const InviteInput = z.object({ name: z.string().trim().min(2, "Enter their name.").max(120), role: z.enum(ASSIGNABLE_ROLES) });

export async function sendInvitation(email: string, name: string, role: StaffRole, token: string) {
  const url = `${SITE_URL}/login/miyodesk/accept?token=${token}`;
  return sendRecruitMail(
    email,
    "Your invitation to MIYO Desk",
    { preheader: `The link works for ${INVITE_HOURS} hours.`, heading: "Join MIYO Desk", paragraphs: [`Hello ${name}, you have been invited to MIYO Desk as ${role.toLowerCase()}.`, "After you accept, you sign in with an emailed code and set up an authenticator app."], button: { label: "Accept the invitation", url }, note: `The link works once and expires in ${INVITE_HOURS} hours.` },
    `Hello ${name}, you have been invited to MIYO Desk as ${role.toLowerCase()}.\n\nAccept: ${url}\n\nThe link works once and expires in ${INVITE_HOURS} hours.`,
  );
}

/** Replaces any open invitation for the address. Refuses addresses that already have an account: nobody is promoted silently. */
export async function createInvitation(tx: Tx, who: Actor | AuditSource, v: { email: string; name: string; role: StaffRole }) {
  const [taken] = await tx.select({ id: recUsers.id }).from(recUsers).where(eq(recUsers.email, v.email));
  if (taken) fail("CONFLICT", "That address already has an account, so it cannot be invited.");
  const token = randomBytes(32).toString("base64url");
  await tx.update(recStaffInvitations).set({ revokedAt: new Date() }).where(and(eq(recStaffInvitations.email, v.email), isNull(recStaffInvitations.acceptedAt), isNull(recStaffInvitations.revokedAt)));
  const [row] = await tx.insert(recStaffInvitations).values({ ...v, tokenHash: sha256(token), invitedBy: who.userId, expiresAt: new Date(Date.now() + INVITE_HOURS * 3600_000) }).returning({ id: recStaffInvitations.id });
  await audit(tx, who, { action: "staff.invite", resource: "staff_invitation", resourceId: row.id, after: { email: v.email, name: v.name, role: v.role } });
  return { id: row.id, token };
}

export async function inviteStaff(actor: Actor, raw: { email: unknown; name: unknown; role: unknown }) {
  await need(actor, "staff.manage", "staff");
  const email = normalEmail(raw.email);
  const p = InviteInput.safeParse(raw);
  if (!p.success) return fail("INVALID", p.error.issues[0].message);
  const inv = await db.transaction((tx) => createInvitation(tx, actor, { email, ...p.data }));
  const delivery = await sendInvitation(email, p.data.name, p.data.role, inv.token);
  if (delivery !== "sent") {
    await db.transaction(async (tx) => {
      await tx.update(recStaffInvitations).set({ revokedAt: new Date() }).where(eq(recStaffInvitations.id, inv.id));
      await audit(tx, actor, { action: "staff.invite_undelivered", resource: "staff_invitation", resourceId: inv.id, outcome: "FAILURE", metadata: { delivery } });
    });
    fail("UNAVAILABLE", delivery === "blocked" ? "That address is not on the staging email allowlist, so the invitation was cancelled." : "The invitation email could not be sent, so it was cancelled. Try again.");
  }
}

export async function revokeInvitation(actor: Actor, id: string) {
  await need(actor, "staff.manage", "staff_invitation", id);
  await db.transaction(async (tx) => {
    const [row] = await tx.update(recStaffInvitations).set({ revokedAt: new Date() }).where(and(eq(recStaffInvitations.id, id), isNull(recStaffInvitations.acceptedAt), isNull(recStaffInvitations.revokedAt))).returning();
    if (!row) fail("NOT_FOUND", "That invitation is no longer open.");
    await audit(tx, actor, { action: "staff.invite_revoked", resource: "staff_invitation", resourceId: id, metadata: { email: row.email } });
  });
}

const openInvite = (token: string) => and(eq(recStaffInvitations.tokenHash, sha256(token)), isNull(recStaffInvitations.acceptedAt), isNull(recStaffInvitations.revokedAt), gt(recStaffInvitations.expiresAt, sql`now()`));

export async function findInvitation(token: string) {
  const [row] = await db.select({ email: recStaffInvitations.email, name: recStaffInvitations.name, role: recStaffInvitations.role }).from(recStaffInvitations).where(openInvite(token));
  return row ?? null;
}

/** Creates the staff account. The link proves the mailbox; a code and an authenticator are still needed to get in. */
export async function acceptInvitation(token: string, info: RequestInfo): Promise<{ email: string }> {
  await limit("invite-ip", info.ip, 20, 900);
  return db.transaction(async (tx) => {
    const [inv] = await tx.update(recStaffInvitations).set({ acceptedAt: new Date() }).where(openInvite(token)).returning();
    if (!inv) return fail("GONE", "This invitation has expired or was already used. Ask for a new one.");
    const [taken] = await tx.select({ id: recUsers.id }).from(recUsers).where(eq(recUsers.email, inv.email));
    if (taken) fail("CONFLICT", "This address already has an account. Ask for an invitation to a different address.");
    const id = crypto.randomUUID();
    await tx.insert(recUsers).values({ id, email: inv.email, name: inv.name, emailVerified: true, accountType: "staff" });
    await tx.insert(recStaff).values({ userId: id, role: inv.role, invitedBy: inv.invitedBy });
    await audit(tx, { userId: id, email: inv.email, role: inv.role, requestId: info.requestId, ip: info.ip, userAgent: info.userAgent }, { action: "staff.create", resource: "user", resourceId: id, after: { email: inv.email, name: inv.name, role: inv.role } });
    return { email: inv.email };
  });
}

export async function listStaff(actor: Actor) {
  await need(actor, "staff.manage", "staff");
  const [staff, invitations] = await Promise.all([
    db.select({ id: recUsers.id, name: recUsers.name, email: recUsers.email, role: recStaff.role, suspendedAt: recUsers.suspendedAt, mfa: recUsers.twoFactorEnabled, createdAt: recStaff.createdAt }).from(recStaff).innerJoin(recUsers, eq(recUsers.id, recStaff.userId)).orderBy(asc(recUsers.name)),
    db.select({ id: recStaffInvitations.id, email: recStaffInvitations.email, name: recStaffInvitations.name, role: recStaffInvitations.role, expiresAt: recStaffInvitations.expiresAt }).from(recStaffInvitations).where(and(isNull(recStaffInvitations.acceptedAt), isNull(recStaffInvitations.revokedAt))).orderBy(desc(recStaffInvitations.createdAt)),
  ]);
  return { staff, invitations };
}

/** Active managers, for the assignment menus. */
export async function listManagers(actor: Actor) {
  await need(actor, "jobs.assign", "staff");
  return db.select({ id: recUsers.id, name: recUsers.name, email: recUsers.email }).from(recStaff).innerJoin(recUsers, eq(recUsers.id, recStaff.userId)).where(and(eq(recStaff.role, "MANAGER"), isNull(recUsers.suspendedAt))).orderBy(asc(recUsers.name));
}

/** Locks every Superadmin row, so two concurrent changes cannot both remove "the other" last one. */
async function guardLastSuperadmin(tx: Tx, userId: string) {
  const admins = await tx.select({ id: recStaff.userId }).from(recStaff).where(eq(recStaff.role, "SUPERADMIN")).for("update");
  if (!admins.some((a) => a.id === userId)) return;
  const active = await tx.select({ id: recUsers.id }).from(recUsers).where(and(inArray(recUsers.id, admins.map((a) => a.id)), isNull(recUsers.suspendedAt)));
  if (active.filter((a) => a.id !== userId).length === 0) fail("CONFLICT", "This is the last active Superadmin, so it cannot be changed.");
}

async function lockStaff(tx: Tx, userId: string) {
  const [row] = await tx.select({ role: recStaff.role, email: recUsers.email, suspendedAt: recUsers.suspendedAt }).from(recStaff).innerJoin(recUsers, eq(recUsers.id, recStaff.userId)).where(eq(recStaff.userId, userId)).for("update");
  return row ?? fail("NOT_FOUND", "We could not find that person.");
}

/** Work never stays assigned to someone who can no longer do it. */
async function releaseWork(tx: Tx, userId: string) {
  await tx.update(recJobAssignments).set({ endedAt: new Date() }).where(and(eq(recJobAssignments.managerId, userId), isNull(recJobAssignments.endedAt)));
  const jobs = await tx.update(recJobs).set({ managerId: null }).where(eq(recJobs.managerId, userId)).returning({ id: recJobs.id });
  const reqs = await tx.update(recRequirements).set({ managerId: null }).where(eq(recRequirements.managerId, userId)).returning({ id: recRequirements.id });
  return { releasedJobs: jobs.map((j) => j.id), releasedRequirements: reqs.map((r) => r.id) };
}

export async function changeStaffRole(actor: Actor, userId: string, role: unknown) {
  await need(actor, "staff.manage", "user", userId);
  const next = z.enum(ASSIGNABLE_ROLES).safeParse(role);
  if (!next.success) return fail("INVALID", "Pick Admin or Manager.");
  if (userId === actor.userId) fail("CONFLICT", "You cannot change your own role.");
  await db.transaction(async (tx) => {
    await guardLastSuperadmin(tx, userId);
    const row = await lockStaff(tx, userId);
    if (row.role === next.data) return;
    if (row.role === "SUPERADMIN") fail("FORBIDDEN", "A Superadmin's role cannot be changed here.");
    await tx.update(recStaff).set({ role: next.data, updatedAt: new Date() }).where(eq(recStaff.userId, userId));
    const released = row.role === "MANAGER" ? await releaseWork(tx, userId) : {};
    await tx.delete(recSessions).where(eq(recSessions.userId, userId));
    await audit(tx, actor, { action: "staff.role_change", resource: "user", resourceId: userId, before: { role: row.role }, after: { role: next.data }, metadata: { email: row.email, ...released } });
  });
}

export async function setStaffSuspended(actor: Actor, userId: string, suspended: boolean) {
  await need(actor, "staff.manage", "user", userId);
  if (userId === actor.userId) fail("CONFLICT", "You cannot suspend your own account.");
  await db.transaction(async (tx) => {
    if (suspended) await guardLastSuperadmin(tx, userId);
    const row = await lockStaff(tx, userId);
    if (Boolean(row.suspendedAt) === suspended) return;
    await tx.update(recUsers).set({ suspendedAt: suspended ? new Date() : null, updatedAt: new Date() }).where(eq(recUsers.id, userId));
    const released = suspended ? await releaseWork(tx, userId) : {};
    if (suspended) await tx.delete(recSessions).where(eq(recSessions.userId, userId));
    await audit(tx, actor, { action: suspended ? "staff.suspend" : "staff.reactivate", resource: "user", resourceId: userId, before: { suspended: !suspended }, after: { suspended }, metadata: { email: row.email, ...released } });
  });
}

export async function revokeStaffSessions(actor: Actor, userId: string) {
  await need(actor, "staff.manage", "user", userId);
  await db.transaction(async (tx) => {
    await lockStaff(tx, userId);
    const gone = await tx.delete(recSessions).where(eq(recSessions.userId, userId)).returning({ id: recSessions.id });
    await audit(tx, actor, { action: "session.revoke_all", resource: "user", resourceId: userId, metadata: { count: gone.length } });
  });
}

/** Lost phone and recovery codes: clears the authenticator and signs the person out. They enrol again at the next sign-in. */
export async function clearMfa(tx: Tx, who: Actor | AuditSource, userId: string) {
  await tx.delete(recTwoFactors).where(eq(recTwoFactors.userId, userId));
  await tx.update(recUsers).set({ twoFactorEnabled: false, updatedAt: new Date() }).where(eq(recUsers.id, userId));
  await tx.delete(recSessions).where(eq(recSessions.userId, userId));
  await audit(tx, who, { action: "mfa.reset", resource: "user", resourceId: userId });
}

export async function resetStaffMfa(actor: Actor, userId: string) {
  await need(actor, "staff.manage", "user", userId);
  if (userId === actor.userId) fail("CONFLICT", "Use a recovery code for your own account.");
  await db.transaction(async (tx) => {
    await lockStaff(tx, userId);
    await clearMfa(tx, actor, userId);
  });
}
