import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "../db";
import { recStaff, recStaffInvitations, recUsers } from "../db/recruit-schema";
import { audit, type AuditSource } from "./audit";
import { assertRecruitOpen, mailAllowed } from "./env";
import { clearMfa, createInvitation, sendInvitation } from "./staff";

type Result = { ok: boolean; message: string };

/** One invitation for the first Superadmin. Running it again changes nothing unless a flag asks for it. */
export async function bootstrapSuperadmin(email: string, opts: { resend?: boolean; resetMfa?: boolean } = {}): Promise<Result> {
  assertRecruitOpen();
  const who: AuditSource = { userId: null, email: "bootstrap script", role: "SYSTEM", requestId: crypto.randomUUID(), ip: "", userAgent: "" };
  if (!mailAllowed(email)) return { ok: false, message: "Stopped: the address in STAGING_SUPERADMIN_EMAIL is not in STAGING_EMAIL_ALLOWLIST, so the invitation could not be delivered. Nothing was created." };
  const made = await db.transaction(async (tx) => {
    // Two copies of the script cannot run this part together.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('rec_bootstrap_superadmin'))`);
    const [admin] = await tx.select({ id: recStaff.userId, email: recUsers.email }).from(recStaff).innerJoin(recUsers, eq(recUsers.id, recStaff.userId)).where(eq(recStaff.role, "SUPERADMIN")).limit(1);
    if (admin) {
      if (opts.resetMfa && admin.email === email) {
        await clearMfa(tx, who, admin.id);
        return { ok: true, message: "Authenticator cleared and sessions ended. The Superadmin sets up a new one at the next sign-in." };
      }
      return { ok: true, message: "Nothing to do: a Superadmin already exists." };
    }
    const [open] = await tx.select({ id: recStaffInvitations.id }).from(recStaffInvitations).where(and(eq(recStaffInvitations.role, "SUPERADMIN"), isNull(recStaffInvitations.acceptedAt), isNull(recStaffInvitations.revokedAt), gt(recStaffInvitations.expiresAt, sql`now()`))).limit(1);
    if (open && !opts.resend) return { ok: true, message: "Nothing to do: a Superadmin invitation is already waiting. Use --resend to replace it." };
    // Whatever address it was for, only the newest Superadmin invitation may work.
    await tx.update(recStaffInvitations).set({ revokedAt: new Date() }).where(and(eq(recStaffInvitations.role, "SUPERADMIN"), isNull(recStaffInvitations.acceptedAt), isNull(recStaffInvitations.revokedAt)));
    const inv = await createInvitation(tx, who, { email, name: "Superadmin", role: "SUPERADMIN" });
    await audit(tx, who, { action: "staff.bootstrap", resource: "staff_invitation", resourceId: inv.id });
    return inv;
  });
  if ("message" in made) return made;
  const delivery = await sendInvitation(email, "Superadmin", "SUPERADMIN", made.token);
  if (delivery === "sent") return { ok: true, message: "Invitation sent to the address in STAGING_SUPERADMIN_EMAIL. It works once, for 72 hours." };
  await db.update(recStaffInvitations).set({ revokedAt: new Date() }).where(eq(recStaffInvitations.id, made.id));
  await audit(db, who, { action: "staff.invite_undelivered", resource: "staff_invitation", resourceId: made.id, outcome: "FAILURE", metadata: { delivery } });
  return { ok: false, message: "The invitation email could not be sent, so the invitation was cancelled. Check the ZeptoMail settings and run it again." };
}
