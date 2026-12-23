import { ActionForm, ConfirmAction } from "@/components/portal/forms";
import { Facts, LINK, PageHead, Section, Status, When } from "@/components/portal/ui";
import { myApplication, STATUS_LABEL } from "@/server/recruit/applications";
import { orNotFound, pageActor } from "@/server/recruit/web";
import { shareConsentAction, withdrawAction } from "../../actions";

export const metadata = { title: "Application" };

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await pageActor("candidate");
  const { app, history } = await orNotFound(myApplication(actor, (await params).id));
  const open = !["SELECTED", "REJECTED", "WITHDRAWN"].includes(app.status);
  return (
    <>
      <PageHead title={app.jobTitle ?? "General CV"} back={{ href: "/candidate/applications", label: "Applications" }} lead={<Status value={app.status} label={STATUS_LABEL[app.status]} />}>
        {open && <ConfirmAction action={withdrawAction} label="Withdraw" title="Withdraw this application?" body="Recruiters will stop considering you for this role. You cannot apply for the same role again." fields={{ id: app.id }} variant="danger" confirm="Withdraw application" />}
      </PageHead>
      <Section title="Progress">
        <ol className="flex flex-col gap-3 font-body text-body-md">
          {history.map((h) => (
            <li key={h.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="w-32 text-body-sm text-on-surface-variant"><When at={h.at} /></span>
              <span className="text-on-surface">{STATUS_LABEL[h.status]}</span>
            </li>
          ))}
        </ol>
      </Section>
      <Section title="What you sent">
        <Facts items={[["Reference", app.ref], ["Job ID", app.jobRef], ["Job location", app.jobLocation], ["Name", app.fullName], ["Email", app.email], ["Phone", app.phone], ["Your city", app.location], ["Your note", app.note], ["CV", <a key="cv" className={LINK} href={`/api/recruit/files/${app.documentId}`}>{app.fileName}</a>]]} />
      </Section>
      {app.jobId && open && (
        <Section title="Sharing with the hiring company">
          <p className="max-w-prose font-body text-body-md text-on-surface-variant">
            {app.shareConsentAt ? "If you are shortlisted, MIYO may show your name, location and CV to the hiring company. Stopping this also removes you from any shortlist the company can see." : "MIYO will not show your details to the hiring company unless you allow it."}
          </p>
          <ActionForm action={shareConsentAction} submit={app.shareConsentAt ? "Stop sharing" : "Allow sharing"} variant="secondary">
            <input type="hidden" name="id" value={app.id} />
            <input type="hidden" name="on" value={app.shareConsentAt ? "0" : "1"} />
          </ActionForm>
        </Section>
      )}
    </>
  );
}
