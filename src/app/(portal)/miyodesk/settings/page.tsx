import { AccountSettings } from "@/components/portal/Account";
import { Facts, Section } from "@/components/portal/ui";
import { can } from "@/server/recruit/authz";
import { pageActor } from "@/server/recruit/web";

export const metadata = { title: "Settings" };

export default async function DeskSettingsPage() {
  const actor = await pageActor("miyodesk");
  const mail = Boolean(process.env.ZEPTOMAIL_API_URL && process.env.ZEPTOMAIL_API_TOKEN && process.env.EMAIL_FROM_ADDRESS);
  const allowed = (process.env.STAGING_EMAIL_ALLOWLIST ?? "").split(",").filter((s) => s.trim()).length;
  return (
    <>
      <AccountSettings actor={actor} />
      {can(actor, "settings.manage") && (
        <Section title="Recruitment settings">
          <p className="max-w-prose font-body text-body-md text-on-surface-variant">These are set on the server for this staging site. They are shown here so you can check them; change them in the hosting settings.</p>
          <Facts items={[["Email delivery", mail ? "Connected" : "Not connected"], ["Approved test recipients", allowed ? `${allowed} ${allowed === 1 ? "rule" : "rules"}` : "None, so no email is sent"], ["Desk sessions", "12 hours"], ["Candidate and company sessions", "7 days"], ["Staff invitations", "72 hours"], ["Largest file", "3 MB"]]} />
        </Section>
      )}
    </>
  );
}
