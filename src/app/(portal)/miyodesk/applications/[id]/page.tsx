import { ActionForm, ConfirmAction } from "@/components/portal/forms";
import { BTN, Facts, Field, Notice, PageHead, Section, Select, Status, When } from "@/components/portal/ui";
import { DESK_STATUSES, getApplication, STATUS_LABEL } from "@/server/recruit/applications";
import { can } from "@/server/recruit/authz";
import { orNotFound, pageActor } from "@/server/recruit/web";
import { applicationStatusAction, shareAction, unshareAction } from "../../actions";

export const metadata = { title: "Application" };

export default async function DeskApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await pageActor("miyodesk");
  const { app, jobTitle, jobRef, requirementId, fileName, profile, history, shares } = await orNotFound(getApplication(actor, (await params).id));
  const shared = shares.find((s) => !s.withdrawnAt);
  const current = (DESK_STATUSES as readonly string[]).includes(app.status) ? app.status : "UNDER_REVIEW";
  return (
    <>
      <PageHead title={app.fullName} back={{ href: "/miyodesk/applications", label: "Applications" }} lead={<span className="flex flex-wrap items-center gap-3"><Status value={app.status} label={STATUS_LABEL[app.status]} />{jobTitle ? `${jobTitle} (${jobRef})` : "General CV"}</span>}>
        <a className={BTN.primary} href={`/api/recruit/files/${app.documentId}`} title={fileName}>Download CV</a>
      </PageHead>
      <Section title="Candidate">
        <Facts items={[["Reference", app.ref], ["Email (verified)", app.email], ["Phone", app.phone], ["City", app.location], ["Applied", <When key="w" at={app.createdAt} />], ["Current role", profile?.headline], ["Experience", profile?.experienceYears == null ? "" : `${profile.experienceYears} years`], ["Skills", profile?.skills.join(", ")]]} />
        {app.note && <div className="max-w-prose font-body text-body-md"><h3 className="font-label text-label-md text-on-surface-variant">Their note</h3><p className="whitespace-pre-line break-words">{app.note}</p></div>}
      </Section>
      <Section title="Update status">
        {app.status === "WITHDRAWN" ? <Notice>The candidate withdrew this application.</Notice> : (
          <ActionForm key={app.status} action={applicationStatusAction} submit="Save" resetOnSuccess>
            <input type="hidden" name="id" value={app.id} />
            <input type="hidden" name="from" value={app.status} />
            <Select label="Status (the candidate sees this)" name="to" value={current} options={DESK_STATUSES.map((s) => [s, STATUS_LABEL[s]] as const)} />
            <Field label="Internal note" name="note" optional rows={3} maxLength={2000} hint="Only MIYO Desk sees this." />
          </ActionForm>
        )}
      </Section>
      {requirementId && can(actor, "requirements.manage") && (
        <Section title="Share with the hiring company">
          {shared ? (
            <div className="flex flex-wrap items-center gap-4 font-body text-body-md">
              <span>The company can see this candidate&apos;s name, city and CV.</span>
              <ConfirmAction action={unshareAction} fields={{ id: shared.id }} label="Stop sharing" title="Stop sharing this candidate?" body="The company loses access to the CV straight away." variant="danger" />
            </div>
          ) : !app.shareConsentAt ? <Notice>The candidate has not agreed to be shown to the hiring company. They can allow it in their dashboard.</Notice> : (
            <ActionForm action={shareAction} submit="Share candidate" variant="secondary">
              <input type="hidden" name="id" value={app.id} />
              <Field label="Summary for the company" name="summary" optional rows={3} maxLength={2000} />
            </ActionForm>
          )}
        </Section>
      )}
      <Section title="History">
        <ol className="flex flex-col divide-y divide-outline-variant font-body text-body-md">
          {history.map((h) => (
            <li key={h.id} className="flex flex-col gap-1 py-3">
              <span className="flex flex-wrap items-center gap-3"><Status value={h.to} label={STATUS_LABEL[h.to]} /><span className="text-body-sm text-on-surface-variant">{h.actor || "Candidate"}, <When at={h.at} utc /></span></span>
              {h.note && <p className="whitespace-pre-line break-words">{h.note}</p>}
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
