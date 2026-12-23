import { ActionForm, ConfirmAction } from "@/components/portal/forms";
import { Facts, PageHead, Section, Status, Table, words } from "@/components/portal/ui";
import { COUNTRIES, myCompany } from "@/server/recruit/companies";
import { decideMemberAction, updateCompanyAction } from "../actions";
import { CompanyFields } from "../CompanyFields";
import { memberActor } from "../member";

export const metadata = { title: "Company profile" };

export default async function CompanyProfilePage() {
  const { company: c, members, memberRole } = await myCompany(await memberActor());
  const owner = memberRole === "OWNER";
  return (
    <>
      <PageHead title="Company profile" lead={owner ? undefined : "Only an owner can change these details."} />
      <Section title="Details">
        {owner ? (
          <ActionForm action={updateCompanyAction} submit="Save profile">
            <input type="hidden" name="version" value={c.version} />
            <CompanyFields v={c} lockName={c.status === "VERIFIED" || c.status === "PENDING"} />
          </ActionForm>
        ) : (
          <Facts items={[["Registered name", c.legalName], ["Name people know", c.displayName], ["Website", c.website], ["Country", COUNTRIES[c.country as keyof typeof COUNTRIES]], ["City", c.city], ["Size", c.sizeBand], ["About", c.about]]} />
        )}
      </Section>
      <Section title="People">
        <Table
          caption="People in this company"
          head={["Name", "Email", "Role", "Status", ...(owner ? ["Actions"] : [])]}
          rows={members.map((m) => ({
            key: m.id,
            cells: [
              m.name || "Not given", m.email, `${words(m.role)}${m.title ? `, ${m.title}` : ""}`, <Status key="s" value={m.status} />,
              ...(owner ? [m.role === "OWNER" ? "" : (
                <span key="a" className="flex flex-wrap justify-end gap-2 md:justify-start">
                  {m.status === "REQUESTED" ? (
                    <>
                      <ConfirmAction action={decideMemberAction} fields={{ id: m.id, decision: "ACTIVE" }} label="Approve" title={`Give ${m.email} access?`} body="They will see your briefs, jobs and shortlisted candidates." />
                      <ConfirmAction action={decideMemberAction} fields={{ id: m.id, decision: "DECLINED" }} label="Decline" title={`Decline ${m.email}?`} body="They will not see anything about your company." variant="danger" />
                    </>
                  ) : <ConfirmAction action={decideMemberAction} fields={{ id: m.id, decision: "REMOVED" }} label="Remove" title={`Remove ${m.email}?`} body="They lose access straight away." variant="danger" />}
                </span>
              )] : []),
            ],
          }))}
        />
      </Section>
    </>
  );
}
