import Link from "next/link";
import { Brief } from "@/components/portal/Brief";
import { ActionForm, ConfirmAction } from "@/components/portal/forms";
import { BTN, Empty, Field, LINK, Notice, PageHead, Section, Select, Status, Table, When, words } from "@/components/portal/ui";
import { getRequirement } from "@/server/recruit/companies";
import { orNotFound } from "@/server/recruit/web";
import { feedbackAction, submitRequirementAction } from "../../actions";
import { memberActor } from "../../member";

export const metadata = { title: "Hiring brief" };

const NEXT: Record<string, string> = { DRAFT: "Only your company can see this draft.", SUBMITTED: "MIYO Desk has your brief and will review it.", IN_REVIEW: "MIYO Desk is reviewing your brief.", ACCEPTED: "MIYO Desk accepted your brief and is working on it.", CLOSED: "This brief is finished." };

export default async function RequirementPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await memberActor();
  const { requirement: r, jobs, shortlist, companyStatus } = await orNotFound(getRequirement(actor, (await params).id));
  const editable = r.status === "DRAFT" || r.status === "CHANGES_REQUESTED";
  return (
    <>
      <PageHead title={r.content.title} back={{ href: "/company/requirements", label: "Hiring briefs" }} lead={<span className="flex flex-wrap items-center gap-3"><Status value={r.status} />{NEXT[r.status]}</span>}>
        {editable && <Link className={BTN.secondary} href={`/company/requirements/${r.id}/edit`}>Edit</Link>}
        {editable && companyStatus === "VERIFIED" && <ConfirmAction action={submitRequirementAction} fields={{ id: r.id }} label="Send to MIYO Desk" title="Send this brief?" body="You cannot edit it while our desk is working on it. It is not published anywhere." variant="primary" />}
      </PageHead>
      <div className="flex flex-col gap-3 pb-6 empty:hidden">
        {(r.status === "CHANGES_REQUESTED" || r.status === "REJECTED") && r.reviewNote && <Notice tone="err">MIYO Desk: {r.reviewNote}</Notice>}
        {editable && companyStatus !== "VERIFIED" && <Notice>Verify your company to send this brief. <Link className="underline" href="/company/verification">Go to verification</Link></Notice>}
      </div>
      {!editable && r.status !== "REJECTED" && (
        <Section title="Shortlisted people">
          {shortlist.length ? (
            <ul className="flex flex-col divide-y divide-outline-variant">
              {shortlist.map((p) => (
                <li key={p.id} className="grid gap-5 py-5 first:pt-0 lg:grid-cols-2">
                  <div className="flex flex-col gap-2 font-body text-body-md">
                    <h3 className="font-headline text-title-md text-on-surface">{p.name}</h3>
                    <p className="text-on-surface-variant">{[p.location, p.jobTitle].filter(Boolean).join(", ")}</p>
                    {p.summary && <p className="whitespace-pre-line text-on-surface">{p.summary}</p>}
                    <a className={LINK} href={`/api/recruit/files/${p.documentId}`}>Download CV</a>
                    {p.feedback.map((f) => <p key={f.id} className="text-body-sm text-on-surface-variant"><Status value={f.decision} /> {f.comment} <When at={f.at} /></p>)}
                  </div>
                  <ActionForm action={feedbackAction} submit="Send feedback" variant="secondary" resetOnSuccess>
                    <input type="hidden" name="itemId" value={p.id} />
                    <Select label="Your answer" name="decision" options={[["INTERVIEW", "Interview"], ["HOLD", "Keep on hold"], ["DECLINE", "Not a fit"]]} value="INTERVIEW" />
                    <Field label="Comment" name="comment" optional rows={3} maxLength={2000} />
                  </ActionForm>
                </li>
              ))}
            </ul>
          ) : <Empty>Nobody has been shared yet. People appear here once we shortlist them and they agree to be shown to you.</Empty>}
        </Section>
      )}
      {jobs.length > 0 && <Section title="Jobs from this brief"><Table caption="Jobs" head={["Job", "Job ID", "Status"]} rows={jobs.map((j) => ({ key: j.id, cells: [j.title, j.ref, <Status key="s" value={j.status} label={words(j.status)} />] }))} /></Section>}
      <Section title="The brief"><Brief c={r.content} /></Section>
    </>
  );
}
