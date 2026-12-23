import { Notice, PageHead } from "@/components/portal/ui";
import { can } from "@/server/recruit/authz";
import { getJob } from "@/server/recruit/jobs";
import { orNotFound, pageActor } from "@/server/recruit/web";
import { updateJobAction } from "../../../actions";
import { JobForm } from "../../JobForm";

export const metadata = { title: "Edit job" };

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await pageActor("miyodesk");
  const { job, revisions } = await orNotFound(getJob(actor, (await params).id));
  const propose = job.status === "PUBLISHED" && !can(actor, "jobs.publish");
  const pending = revisions.find((r) => r.status === "PENDING");
  return (
    <>
      <PageHead title={`Edit: ${job.content.title}`} back={{ href: `/miyodesk/jobs/${job.id}`, label: "Back to the job" }} />
      <div className="flex flex-col gap-3 pb-6 empty:hidden">
        {propose && <Notice>This job is public. Your changes go to an Admin, and candidates keep seeing the current version until they are approved.{pending && " You are editing the change that is already waiting."}</Notice>}
        {!propose && job.status === "PUBLISHED" && <Notice>This job is public. Your changes show straight away.</Notice>}
      </div>
      <JobForm action={updateJobAction} submit={propose ? "Send change for approval" : "Save"} hidden={{ id: job.id, version: job.version }} v={propose && pending ? pending.content : job.content} notes={job.internalNotes} />
    </>
  );
}
