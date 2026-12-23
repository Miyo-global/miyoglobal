import { ActionForm } from "@/components/portal/forms";
import { Field, Select } from "@/components/portal/ui";
import type { RequirementContent } from "@/server/db/recruit-schema";
import { EMPLOYMENT_TYPES, WORK_MODES } from "@/server/recruit/jobs";
import { saveRequirementAction } from "../actions";

export function RequirementForm({ id, version = 0, v }: { id?: string; version?: number; v?: RequirementContent }) {
  return (
    <ActionForm action={saveRequirementAction} submit="Save draft">
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="version" value={version} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Role title" name="title" required minLength={3} maxLength={160} defaultValue={v?.title} />
        <Field label="Openings" name="openings" type="number" required min={1} max={5000} defaultValue={v?.openings ?? 1} />
        <Field label="Location" name="location" maxLength={160} defaultValue={v?.location} hint="Needed before you send the brief." />
        <Field label="Experience" name="experience" optional maxLength={120} placeholder="5 to 8 years" defaultValue={v?.experience} />
        <Select label="Work mode" name="workMode" all="Not decided" value={v?.workMode} options={WORK_MODES.map((x) => [x, x] as const)} />
        <Select label="Employment type" name="employmentType" all="Not decided" value={v?.employmentType} options={EMPLOYMENT_TYPES.map((x) => [x, x] as const)} />
        <Field label="Budget" name="budget" optional maxLength={160} defaultValue={v?.budget} hint="Only MIYO Desk sees this." />
        <Field label="Start by" name="startBy" optional maxLength={80} defaultValue={v?.startBy} />
      </div>
      <Field label="What will this person do?" name="description" rows={9} maxLength={10000} defaultValue={v?.description} hint="A few sentences or more. Needed before you send the brief." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Must have" name="mustHave" optional rows={5} defaultValue={v?.mustHave.join("\n")} hint="One per line." />
        <Field label="Nice to have" name="niceToHave" optional rows={5} defaultValue={v?.niceToHave.join("\n")} hint="One per line." />
      </div>
    </ActionForm>
  );
}
