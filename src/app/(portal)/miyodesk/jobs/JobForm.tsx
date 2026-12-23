import type { ReactNode } from "react";
import { ActionForm } from "@/components/portal/forms";
import { Field, Select } from "@/components/portal/ui";
import { SECTORS } from "@/lib/jobs";
import type { JobContent } from "@/server/db/recruit-schema";
import { CURRENCIES, EMPLOYMENT_TYPES, WORK_MODES } from "@/server/recruit/jobs";
import type { ActionState } from "@/server/recruit/web";

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="flex flex-col gap-5 border-t border-outline-variant pt-6">
    <legend className="float-left w-full font-headline text-title-lg text-on-surface">{title}</legend>
    {children}
  </fieldset>
);
const Check = ({ name, label, on }: { name: string; label: string; on?: boolean }) => (
  <label className="flex min-h-11 items-center gap-3 font-body text-body-md text-on-surface">
    <input type="checkbox" name={name} defaultChecked={on} className="size-5 rounded-sm border-outline text-primary focus:ring-primary" />
    {label}
  </label>
);

export function JobForm({ action, submit, hidden, v = {}, notes = "", managers }: { action: (p: ActionState, f: FormData) => Promise<ActionState>; submit: string; hidden: Record<string, string | number>; v?: Partial<JobContent>; notes?: string; managers?: { id: string; name: string }[] }) {
  const text = (x?: string[]) => x?.join("\n");
  return (
    <ActionForm action={action} submit={submit} className="flex flex-col gap-8">
      {Object.entries(hidden).map(([k, x]) => <input key={k} type="hidden" name={k} value={x} />)}
      <Group title="Role">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Job title" name="title" required minLength={3} maxLength={160} defaultValue={v.title} />
          <Select label="Sector" name="sector" options={SECTORS.map((s) => [s.slug, s.name] as const)} value={v.sector ?? "technology"} />
          <Field label="Department" name="department" optional maxLength={120} defaultValue={v.department} />
          <Field label="Openings" name="openings" type="number" required min={1} max={5000} defaultValue={v.openings ?? 1} />
          <Select label="Employment type" name="employmentType" all="Not stated" value={v.employmentType} options={EMPLOYMENT_TYPES.map((x) => [x, x] as const)} />
          <Field label="Application deadline" name="deadline" type="date" optional defaultValue={v.deadline} hint="Applications close at the end of this day in India." />
        </div>
      </Group>
      <Group title="Company">
        <Field label="Company name" name="companyName" optional maxLength={160} defaultValue={v.companyName} />
        <Check name="showCompany" label="Show the company name on the public job" on={v.showCompany} />
      </Group>
      <Group title="Place">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Location" name="location" maxLength={160} defaultValue={v.location} hint="City, or cities separated by /" />
          <Field label="Country" name="country" optional maxLength={80} defaultValue={v.country} />
          <Select label="Work mode" name="workMode" all="Not stated" value={v.workMode} options={WORK_MODES.map((x) => [x, x] as const)} />
        </div>
      </Group>
      <Group title="Description">
        <Field label="Job description" name="description" rows={12} maxLength={20000} defaultValue={v.description} hint="Start a line with • for a bullet. Leave a blank line between paragraphs." />
        <Field label="Responsibilities" name="responsibilities" optional rows={6} defaultValue={text(v.responsibilities)} hint="One per line." />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Required skills" name="requiredSkills" optional rows={5} defaultValue={text(v.requiredSkills)} hint="One per line." />
          <Field label="Preferred skills" name="preferredSkills" optional rows={5} defaultValue={text(v.preferredSkills)} hint="One per line." />
        </div>
        <Field label="Qualifications" name="qualifications" optional rows={3} defaultValue={text(v.qualifications)} hint="One per line." />
      </Group>
      <Group title="Experience and pay">
        <div className="grid gap-5 grid-cols-2 lg:grid-cols-5">
          <Field label="Min years" name="experienceMin" type="number" min={0} max={60} step={0.5} defaultValue={v.experienceMin ?? ""} />
          <Field label="Max years" name="experienceMax" type="number" min={0} max={60} step={0.5} defaultValue={v.experienceMax ?? ""} />
          <Field label="Min salary a year" name="salaryMin" type="number" min={0} defaultValue={v.salaryMin ?? ""} />
          <Field label="Max salary a year" name="salaryMax" type="number" min={0} defaultValue={v.salaryMax ?? ""} />
          <Select label="Currency" name="salaryCurrency" options={CURRENCIES.map((x) => [x, x] as const)} value={v.salaryCurrency ?? "INR"} />
        </div>
        <Check name="showSalary" label="Show the salary on the public job" on={v.showSalary} />
      </Group>
      <Group title="For MIYO Desk only">
        {managers && <Select label="Assigned manager" name="managerId" all="Unassigned" options={managers.map((m) => [m.id, m.name] as const)} />}
        <Field label="Internal notes" name="internalNotes" optional rows={4} maxLength={5000} defaultValue={notes} hint="Never shown to candidates or companies." />
      </Group>
    </ActionForm>
  );
}
