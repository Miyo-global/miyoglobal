import { ActionForm, ConfirmAction } from "@/components/portal/forms";
import { Field, LINK, PageHead, Section, When } from "@/components/portal/ui";
import { getProfile } from "@/server/recruit/applications";
import { pageActor } from "@/server/recruit/web";
import { removeCvAction, saveCvAction, saveProfileAction } from "../actions";

export const metadata = { title: "Profile and CV" };

export default async function ProfilePage() {
  const actor = await pageActor("candidate");
  const { profile: p, cvName, cvAt } = await getProfile(actor);
  return (
    <>
      <PageHead title="Profile and CV" lead="Recruiters see this next to your applications." />
      <Section title="CV">
        {p.cvId && cvName && (
          <div className="flex flex-wrap items-center gap-4 font-body text-body-md">
            <a className={LINK} href={`/api/recruit/files/${p.cvId}`}>{cvName}</a>
            <span className="text-body-sm text-on-surface-variant">Added <When at={cvAt} /></span>
            <ConfirmAction action={removeCvAction} label="Remove" title="Remove this CV?" body="Applications you already sent keep their copy." confirm="Remove CV" variant="danger" />
          </div>
        )}
        <ActionForm action={saveCvAction} submit={p.cvId ? "Replace CV" : "Upload CV"} busy="Uploading…" variant="secondary" resetOnSuccess>
          <Field label="Choose a file" name="cv" type="file" required accept=".pdf,.docx" hint="PDF or DOCX, up to 3 MB." />
        </ActionForm>
      </Section>
      <Section title="Details">
        <ActionForm action={saveProfileAction} submit="Save profile">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" name="fullName" required maxLength={120} autoComplete="name" defaultValue={p.fullName} />
            <Field label="Email" name="email" value={actor.email} readOnly hint="Verified. This is how you sign in." />
            <Field label="Phone" name="phone" type="tel" optional maxLength={40} autoComplete="tel" defaultValue={p.phone} />
            <Field label="Current location" name="location" optional maxLength={120} defaultValue={p.location} />
            <Field label="Current role" name="headline" optional maxLength={160} defaultValue={p.headline} />
            <Field label="Years of experience" name="experienceYears" type="number" optional min={0} max={60} step={0.5} defaultValue={p.experienceYears ?? ""} />
          </div>
          <Field label="Skills" name="skills" optional rows={3} defaultValue={p.skills.join(", ")} hint="Separate skills with commas." />
          <Field label="Experience" name="experience" optional rows={7} maxLength={5000} defaultValue={p.experience} hint="Recent roles, in your own words." />
        </ActionForm>
      </Section>
    </>
  );
}
