import Link from "next/link";
import { ConfirmAction } from "@/components/portal/forms";
import { Empty, Facts, LINK, PageHead, Section, size, Status, Table, When, words } from "@/components/portal/ui";
import { COUNTRIES, getCompany } from "@/server/recruit/companies";
import { orNotFound, pageActor } from "@/server/recruit/web";
import { deskMemberAction, verificationDecisionAction } from "../../actions";

export const metadata = { title: "Company" };

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await pageActor("miyodesk");
  const { company: c, members, cases, documents, requirements } = await orNotFound(getCompany(actor, (await params).id));
  return (
    <>
      <PageHead title={c.displayName} back={{ href: "/miyodesk/companies", label: "Companies" }} lead={<Status value={c.status} />} />
      <Section title="Verification">
        {cases.length ? (
          <ul className="flex flex-col divide-y divide-outline-variant">
            {cases.map((v) => (
              <li key={v.id} className="flex flex-col gap-3 py-4 first:pt-0">
                <span className="flex flex-wrap items-center gap-3 font-body text-body-md"><Status value={v.status} />{v.registrationType} {v.registrationNumber}<span className="text-body-sm text-on-surface-variant">Sent <When at={v.createdAt} /></span></span>
                {v.note && <p className="font-body text-body-md">{v.note}</p>}
                <ul className="flex flex-wrap gap-x-5 gap-y-1 font-body text-body-md">{documents.filter((d) => v.documentIds.includes(d.id)).map((d) => <li key={d.id}><a className={LINK} href={`/api/recruit/files/${d.id}`}>{d.fileName}</a> <span className="text-body-sm text-on-surface-variant">{size(d.size)}</span></li>)}</ul>
                {v.decisionNote && <p className="font-body text-body-sm text-on-surface-variant">Note to the company: {v.decisionNote}</p>}
                {v.status === "SUBMITTED" && (
                  <div className="flex flex-wrap gap-3">
                    <ConfirmAction action={verificationDecisionAction} fields={{ id: v.id, approve: 1 }} label="Approve" title={`Verify ${c.displayName}?`} body="They can then send hiring briefs to the desk." variant="primary" note="Note to the company (optional)" />
                    <ConfirmAction action={verificationDecisionAction} fields={{ id: v.id, approve: 0 }} label="Reject" title="Reject this request?" body="The company can correct it and send it again." variant="danger" note="What should they fix?" noteRequired />
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : <Empty>The company has not sent any documents yet.</Empty>}
      </Section>
      <Section title="Profile">
        <Facts items={[["Registered name", c.legalName], ["Email domain", c.domain], ["Website", c.website && <a className={LINK} href={c.website} rel="noopener noreferrer nofollow" target="_blank">{c.website}</a>], ["Country", COUNTRIES[c.country as keyof typeof COUNTRIES]], ["City", c.city], ["Size", c.sizeBand], ["About", c.about]]} />
      </Section>
      <Section title="People">
        <Table caption="People" head={["Name", "Email", "Role", "Status", "Actions"]} rows={members.map((m) => ({ key: m.id, cells: [m.name || "Not given", m.email, words(m.role), <Status key="s" value={m.status} />, m.status === "REQUESTED" ? (
          <span key="a" className="flex flex-wrap gap-2">
            <ConfirmAction action={deskMemberAction} fields={{ id: m.id, decision: "ACTIVE" }} label="Approve" title={`Give ${m.email} access?`} body={`They will see ${c.displayName}'s briefs and shortlists.`} />
            <ConfirmAction action={deskMemberAction} fields={{ id: m.id, decision: "DECLINED" }} label="Decline" title={`Decline ${m.email}?`} body="They will not get access." variant="danger" />
          </span>
        ) : ""] }))} />
      </Section>
      <Section title="Requirements">
        {requirements.length ? <Table caption="Requirements" head={["Role", "Status"]} rows={requirements.map((r) => ({ key: r.id, cells: [<Link key="l" className={LINK} href={`/miyodesk/requirements/${r.id}`}>{r.content.title}</Link>, <Status key="s" value={r.status} />] }))} /> : <Empty>No briefs sent yet.</Empty>}
      </Section>
    </>
  );
}
