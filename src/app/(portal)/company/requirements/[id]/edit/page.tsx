import { notFound } from "next/navigation";
import { PageHead } from "@/components/portal/ui";
import { getRequirement } from "@/server/recruit/companies";
import { orNotFound } from "@/server/recruit/web";
import { memberActor } from "../../../member";
import { RequirementForm } from "../../RequirementForm";

export const metadata = { title: "Edit hiring brief" };

export default async function EditRequirementPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await memberActor();
  const { requirement: r } = await orNotFound(getRequirement(actor, (await params).id));
  if (r.status !== "DRAFT" && r.status !== "CHANGES_REQUESTED") notFound();
  return (
    <>
      <PageHead title={`Edit: ${r.content.title}`} back={{ href: `/company/requirements/${r.id}`, label: "Back to the brief" }} />
      <RequirementForm id={r.id} version={r.version} v={r.content} />
    </>
  );
}
