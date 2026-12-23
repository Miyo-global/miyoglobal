import { PageHead } from "@/components/portal/ui";
import { memberActor } from "../../member";
import { RequirementForm } from "../RequirementForm";

export const metadata = { title: "New hiring brief" };

export default async function NewRequirementPage() {
  await memberActor();
  return (
    <>
      <PageHead title="New hiring brief" back={{ href: "/company/requirements", label: "Hiring briefs" }} lead="Save a draft first. You send it to MIYO Desk from the next page." />
      <RequirementForm />
    </>
  );
}
