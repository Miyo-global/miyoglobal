import { ActionForm, ConfirmAction } from "@/components/portal/forms";
import { Empty, Field, PageHead, Section, Select, Status, Table, When, words } from "@/components/portal/ui";
import { listStaff } from "@/server/recruit/staff";
import { orNotFound, pageActor } from "@/server/recruit/web";
import { inviteAction, revokeInviteAction, staffAction } from "../actions";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const actor = await pageActor("miyodesk");
  const { staff, invitations } = await orNotFound(listStaff(actor));
  return (
    <>
      <PageHead title="Team" lead="Only a Superadmin can add people or change what they can do." />
      <Section title="Invite someone">
        <ActionForm action={inviteAction} submit="Send invitation" busy="Sending…" resetOnSuccess>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Name" name="name" required minLength={2} maxLength={120} />
            <Field label="Work email" name="email" type="email" required maxLength={160} />
            <Select label="Role" name="role" options={[["MANAGER", "Manager"], ["ADMIN", "Admin"]]} value="MANAGER" />
          </div>
        </ActionForm>
      </Section>
      <Section title="People">
        <Table
          caption="Staff"
          head={["Name", "Email", "Role", "Authenticator", "Status", "Actions"]}
          rows={staff.map((s) => ({
            key: s.id,
            cells: [
              s.name, s.email, words(s.role), s.mfa ? "On" : "Not set up", <Status key="s" value={s.suspendedAt ? "SUSPENDED" : "ACTIVE"} />,
              s.id === actor.userId ? "You" : (
                <span key="a" className="flex flex-wrap justify-end gap-2 md:justify-start">
                  {s.role !== "SUPERADMIN" && <ConfirmAction action={staffAction} fields={{ id: s.id, what: s.role === "ADMIN" ? "MANAGER" : "ADMIN" }} label={s.role === "ADMIN" ? "Make Manager" : "Make Admin"} title={`Change ${s.name} to ${s.role === "ADMIN" ? "Manager" : "Admin"}?`} body={`They are signed out and get the new access at the next sign-in.${s.role === "MANAGER" ? " Jobs assigned to them become unassigned." : ""}`} />}
                  <ConfirmAction action={staffAction} fields={{ id: s.id, what: "sessions" }} label="Sign out" title={`Sign ${s.name} out everywhere?`} body="They can sign in again." />
                  <ConfirmAction action={staffAction} fields={{ id: s.id, what: "mfa" }} label="Reset authenticator" title={`Reset ${s.name}'s authenticator?`} body="Do this only after you have confirmed who is asking. They set up a new one at the next sign-in." />
                  <ConfirmAction action={staffAction} fields={{ id: s.id, what: s.suspendedAt ? "reactivate" : "suspend" }} label={s.suspendedAt ? "Reactivate" : "Suspend"} title={s.suspendedAt ? `Reactivate ${s.name}?` : `Suspend ${s.name}?`} body={s.suspendedAt ? "They can sign in again." : "They are signed out at once and cannot sign in. Their assigned work becomes unassigned."} variant={s.suspendedAt ? "secondary" : "danger"} />
                </span>
              ),
            ],
          }))}
        />
      </Section>
      <Section title="Open invitations">
        {invitations.length ? <Table caption="Open invitations" head={["Name", "Email", "Role", "Expires", "Actions"]} rows={invitations.map((i) => ({ key: i.id, cells: [i.name, i.email, words(i.role), <When key="w" at={i.expiresAt} />, <ConfirmAction key="r" action={revokeInviteAction} fields={{ id: i.id }} label="Cancel" title={`Cancel the invitation to ${i.email}?`} body="The link stops working." confirm="Cancel invitation" variant="danger" />] }))} /> : <Empty>No invitations are waiting.</Empty>}
      </Section>
    </>
  );
}
