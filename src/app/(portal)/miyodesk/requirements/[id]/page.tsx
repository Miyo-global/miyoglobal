import Link from "next/link";
import { Brief } from "@/components/portal/Brief";
import { ActionForm, ConfirmAction } from "@/components/portal/forms";
import { BTN, Empty, LINK, Notice, PageHead, Section, Select, Status, Table, When } from "@/components/portal/ui";
import { can } from "@/server/recruit/authz";
import { getRequirement, requirementMoves } from "@/server/recruit/companies";
import { listManagers } from "@/server/recruit/staff";
import { orNotFound, pageActor } from "@/server/recruit/web";
import { assignRequirementAction, requirementDecisionAction } from "../../actions";

export const metadata = { title: "Requirement" };

const STEP: Record<string, { label: string; title: string; body: string; note?: string; variant: "primary" | "secondary" | "danger" }> = {
  IN_REVIEW: { label: "Start review", title: "Start reviewing this brief?", body: "The company sees that someone is looking at it.", variant: "secondary" },
  ACCEPTED: { label: "Accept", title: "Accept this brief?", body: "You can then create jobs from it and share shortlists.", variant: "primary" },
  CHANGES_REQUESTED: { label: "Ask for changes", title: "Ask the company for changes?", body: "They can edit the brief and send it again.", note: "What should change?", variant: "secondary" },
  REJECTED: { label: "Reject", title: "Reject this brief?", body: "This is final. The company would write a new brief.", note: "Why?", variant: "danger" },
  CLOSED: { label: "Close", title: "Close this requirement?", body: "Use this when hiring is finished.", variant: "secondary" },
};

export default async function DeskRequirementPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await pageActor("miyodesk");
  const { requirement: r, companyName, jobs, shortlist } = await orNotFound(getRequirement(actor, (await params).id));
  const admin = can(actor, "requirements.manage");
  const managers = admin ? await listManagers(actor) : [];
  return (
    <>
      <PageHead title={r.content.title} back={{ href: "/miyodesk/requirements", label: "Requirements" }} lead={<span className="flex flex-wrap items-center gap-3"><Status value={r.status} />{admin ? <Link className={LINK} href={`/miyodesk/companies/${r.companyId}`}>{companyName}</Link> : companyName}</span>}>
        {(r.status === "ACCEPTED" || r.status === "IN_REVIEW") && <Link className={BTN.primary} href={`/miyodesk/jobs/new?requirement=${r.id}`}>Create a job</Link>}
        {admin && requirementMoves(r.status).map((to) => { const s = STEP[to]; return <ConfirmAction key={to} action={requirementDecisionAction} fields={{ id: r.id, to }} label={s.label} title={s.title} body={s.body} note={s.note} noteRequired={Boolean(s.note)} variant={s.variant} />; })}
      </PageHead>
      {r.reviewNote && <div className="pb-6"><Notice>Note to the company: {r.reviewNote}</Notice></div>}
      <Section title="The brief"><Brief c={r.content} /></Section>
      {admin && (
        <Section title="Assignment">
          <ActionForm key={r.managerId} action={assignRequirementAction} submit="Save assignment" variant="secondary" className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="id" value={r.id} />
            <Select label="Assigned manager" name="managerId" all="Unassigned" value={r.managerId ?? ""} options={managers.map((m) => [m.id, m.name] as const)} />
          </ActionForm>
        </Section>
      )}
      <Section title="Jobs">
        {jobs.length ? <Table caption="Jobs" head={["Job", "Job ID", "Status"]} rows={jobs.map((j) => ({ key: j.id, cells: [<Link key="l" className={LINK} href={`/miyodesk/jobs/${j.id}`}>{j.title}</Link>, j.ref, <Status key="s" value={j.status} />] }))} /> : <Empty>No jobs from this brief yet.</Empty>}
      </Section>
      <Section title="Shared with the company">
        {shortlist.length ? <Table caption="Shortlist" head={["Candidate", "Shared", "Latest feedback"]} rows={shortlist.map((s) => ({ key: s.id, cells: [<Link key="l" className={LINK} href={`/miyodesk/applications/${s.applicationId}`}>{s.name}</Link>, <When key="w" at={s.createdAt} />, s.feedback[0] ? <span key="f"><Status value={s.feedback[0].decision} /> {s.feedback[0].comment}</span> : "None yet"] }))} /> : <Empty>Nobody shared yet. Shortlist an applicant and share them from their application.</Empty>}
      </Section>
    </>
  );
}
