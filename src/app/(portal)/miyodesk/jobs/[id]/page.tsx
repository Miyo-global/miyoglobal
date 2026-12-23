import Link from "next/link";
import { Diff } from "@/components/portal/Diff";
import { ActionForm, ConfirmAction } from "@/components/portal/forms";
import { BTN, Facts, LINK, Notice, PageHead, Section, Select, Status, When } from "@/components/portal/ui";
import { diff } from "@/server/recruit/audit";
import { can } from "@/server/recruit/authz";
import { getJob, isOpen, movesFor } from "@/server/recruit/jobs";
import { listManagers } from "@/server/recruit/staff";
import { one, orNotFound, pageActor, type Search } from "@/server/recruit/web";
import { assignJobAction, decideRevisionAction, duplicateJobAction, moveJobAction } from "../../actions";
import { JobView } from "./JobView";

export const metadata = { title: "Job" };

const MOVE = {
  submit: { label: "Submit for approval", title: "Submit this job?", body: "An Admin reviews it. You cannot edit it until they decide.", variant: "primary" },
  publish: { label: "Publish", title: "Publish this job?", body: "It appears on the public Apply page straight away.", variant: "primary" },
  reject: { label: "Send back", title: "Send this job back?", body: "It returns to draft with your note.", variant: "secondary", note: "What needs to change?" },
  close: { label: "Close", title: "Close this job?", body: "It leaves the Apply page and takes no more applications. Existing applications stay.", variant: "danger" },
  archive: { label: "Archive", title: "Archive this job?", body: "It leaves every active list and cannot be edited again. Its history and applications are kept.", variant: "danger" },
} as const;

export default async function JobPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const actor = await pageActor("miyodesk");
  const sp = await searchParams;
  const { job, revisions, managerName, createdByName, updatedByName } = await orNotFound(getJob(actor, (await params).id));
  const admin = can(actor, "jobs.publish");
  const managers = admin ? await listManagers(actor) : [];
  const pending = revisions.find((r) => r.status === "PENDING");
  const canEdit = job.status !== "ARCHIVED" && (admin || job.status === "DRAFT" || job.status === "PUBLISHED");
  const change = pending && diff(job.content, pending.content);
  return (
    <>
      <PageHead title={job.content.title} back={{ href: "/miyodesk/jobs", label: "Jobs" }} lead={<span className="flex flex-wrap items-center gap-3"><Status value={job.status} />{job.ref}</span>}>
        {canEdit && <Link className={BTN.secondary} href={`/miyodesk/jobs/${job.id}/edit`}>Edit</Link>}
        {movesFor(actor, job.status).map((m) => {
          const x = MOVE[m];
          const label = m === "publish" && job.status === "CLOSED" ? "Reopen" : m === "publish" && job.status === "PENDING_APPROVAL" ? "Approve and publish" : x.label;
          return <ConfirmAction key={m} action={moveJobAction} fields={{ id: job.id, move: m, version: job.version }} label={label} title={x.title} body={x.body} variant={x.variant} {...("note" in x ? { note: x.note, noteRequired: true } : {})} />;
        })}
      </PageHead>
      <div className="flex flex-col gap-3 pb-6 empty:hidden">
        {one(sp, "pending") && pending && <Notice tone="ok">Your change is waiting for approval. The public version has not changed.</Notice>}
        {one(sp, "saved") && <Notice tone="ok">Saved.</Notice>}
        {job.reviewNote && job.status === "DRAFT" && <Notice tone="err">Sent back: {job.reviewNote}</Notice>}
        {job.status === "PUBLISHED" && !isOpen(job) && <Notice tone="err">The application deadline has passed, so this job is hidden from the Apply page.</Notice>}
      </div>

      {pending && change && (
        <Section title="Change waiting for approval" aside={admin && (
          <span className="flex flex-wrap gap-3">
            <ConfirmAction action={decideRevisionAction} fields={{ id: pending.id, approve: 1 }} label="Approve change" title="Approve this change?" body="It replaces the public version straight away." variant="primary" />
            <ConfirmAction action={decideRevisionAction} fields={{ id: pending.id, approve: 0 }} label="Reject" title="Reject this change?" body="The public version stays as it is." note="Why?" noteRequired variant="danger" />
          </span>
        )}>
          <p className="font-body text-body-sm text-on-surface-variant">By {pending.author ?? "someone"}, <When at={pending.createdAt} /></p>
          {pending.baseVersion !== job.version && <Notice tone="err">The published job changed after this was written, so it cannot be approved. Reject it and ask for a fresh change.</Notice>}
          <Diff {...change} />
        </Section>
      )}

      <Section title="As candidates see it" aside={isOpen(job) && <a className={LINK} href={`/apply?job=${encodeURIComponent(job.ref)}#apply-form`}>Open on the Apply page</a>}>
        <JobView job={job} />
      </Section>

      <Section title="Desk details" aside={<Link className={LINK} href={`/miyodesk/applications?job=${job.id}`}>See applications</Link>}>
        <Facts items={[["Manager", managerName ?? "Unassigned"], ["Company", job.content.companyName ? `${job.content.companyName} (${job.content.showCompany ? "public" : "hidden from candidates"})` : ""], ["Salary", job.content.salaryMin !== null || job.content.salaryMax !== null ? `${job.content.salaryCurrency} ${job.content.salaryMin ?? "?"} to ${job.content.salaryMax ?? "?"} (${job.content.showSalary ? "public" : "hidden from candidates"})` : ""], ["Country", job.content.country], ["Created by", createdByName ?? (job.source === "sheet-import" ? "Imported from the public site" : "")], ["Last edited by", updatedByName], ["Created", <When key="c" at={job.createdAt} />], ["Published", <When key="p" at={job.publishedAt} />], ["Internal notes", job.internalNotes && <span className="whitespace-pre-line">{job.internalNotes}</span>], ["Requirement", job.requirementId && <Link className={LINK} href={`/miyodesk/requirements/${job.requirementId}`}>Open the brief</Link>]]} />
        <div className="flex flex-wrap items-end gap-6">
          {admin && job.status !== "ARCHIVED" && (
            <ActionForm key={job.managerId} action={assignJobAction} submit="Save assignment" variant="secondary" className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={job.id} />
              <Select label="Assigned manager" name="managerId" all="Unassigned" value={job.managerId ?? ""} options={managers.map((m) => [m.id, m.name] as const)} />
            </ActionForm>
          )}
          <ConfirmAction action={duplicateJobAction} fields={{ id: job.id }} label="Duplicate as draft" title="Copy this job?" body="A new draft opens with the same content and a new job ID." />
        </div>
      </Section>

      <Section title="Version history" aside={can(actor, "audit.view") && <Link className={LINK} href={`/miyodesk/audit-logs?resource=job&id=${job.id}`}>Audit history of this job</Link>}>
        <ol className="flex flex-col divide-y divide-outline-variant">
          {revisions.map((r, i) => {
            const prev = revisions.slice(i + 1).find((x) => x.status === "APPLIED" || x.status === "APPROVED");
            const d = prev ? diff(prev.content, r.content) : null;
            return (
              <li key={r.id} className="py-3">
                <details>
                  <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 font-body text-body-md">
                    <span className="font-semibold">Version {r.number}</span>
                    <Status value={r.status} label={{ APPLIED: "Saved", PENDING: "Waiting", APPROVED: "Approved", REJECTED: "Rejected" }[r.status]} />
                    <span className="text-body-sm text-on-surface-variant">{r.author ?? "Import"}, <When at={r.createdAt} /></span>
                  </summary>
                  <div className="flex flex-col gap-3 pt-3">
                    {r.reviewNote && <p className="font-body text-body-sm">Note: {r.reviewNote}</p>}
                    {d ? (d.fields.length ? <Diff {...d} /> : <p className="font-body text-body-sm text-on-surface-variant">Same content as the version before it.</p>) : <p className="font-body text-body-sm text-on-surface-variant">The first version.</p>}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </Section>
    </>
  );
}
