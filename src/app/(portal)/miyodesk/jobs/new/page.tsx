import { PageHead } from "@/components/portal/ui";
import { can } from "@/server/recruit/authz";
import { getRequirement } from "@/server/recruit/companies";
import { listManagers } from "@/server/recruit/staff";
import { one, orNotFound, pageActor, type Search } from "@/server/recruit/web";
import { createJobAction } from "../../actions";
import { JobForm } from "../JobForm";

export const metadata = { title: "New job" };

export default async function NewJobPage({ searchParams }: { searchParams: Search }) {
  const actor = await pageActor("miyodesk");
  const id = one(await searchParams, "requirement");
  const [from, managers] = await Promise.all([id ? orNotFound(getRequirement(actor, id)) : null, can(actor, "jobs.assign") ? listManagers(actor) : undefined]);
  const c = from?.requirement.content;
  return (
    <>
      <PageHead title="New job" back={{ href: id ? `/miyodesk/requirements/${id}` : "/miyodesk/jobs", label: id ? "Requirement" : "Jobs" }} lead={from ? `From ${from.companyName}'s brief. Rewrite it for candidates before publishing: budget and internal details are not copied.` : "Saved as a draft. Nothing is public until an Admin publishes it."} />
      <JobForm action={createJobAction} submit="Save draft" hidden={id ? { requirementId: id } : {}} managers={managers} v={c && { title: c.title, openings: c.openings, location: c.location, workMode: c.workMode, employmentType: c.employmentType, description: c.description, requiredSkills: c.mustHave, preferredSkills: c.niceToHave, companyName: from?.companyName }} />
    </>
  );
}
