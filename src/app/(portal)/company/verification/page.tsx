import { ActionForm } from "@/components/portal/forms";
import { Field, Notice, PageHead, Section, Select, Status, Table, When } from "@/components/portal/ui";
import { myCompany, REGISTRATION_TYPES } from "@/server/recruit/companies";
import { verificationAction } from "../actions";
import { memberActor } from "../member";

export const metadata = { title: "Verification" };

export default async function VerificationPage() {
  const { company, cases, memberRole } = await myCompany(await memberActor());
  const last = cases[0];
  return (
    <>
      <PageHead title="Company verification" lead="We check that your company is registered before we work on a brief. A person at MIYO reviews every request." />
      {company.status === "VERIFIED" && <Notice tone="ok">{company.displayName} is verified. You can send hiring briefs.</Notice>}
      {company.status === "PENDING" && <Notice>Your documents are with a reviewer. We notify you when there is a decision.</Notice>}
      {company.status === "REJECTED" && last && <Notice tone="err">We could not verify the company: {last.decisionNote} You can send it again below.</Notice>}
      {(company.status === "UNVERIFIED" || company.status === "REJECTED") && (memberRole === "OWNER" ? (
        <Section title="Send your documents">
          <ActionForm action={verificationAction} submit="Send for review" busy="Uploading…">
            <div className="grid gap-5 sm:grid-cols-2">
              <Select label="Registration type" name="registrationType" options={REGISTRATION_TYPES.map((r) => [r, r] as const)} value={last?.registrationType ?? "GSTIN"} />
              <Field label="Registration number" name="registrationNumber" required minLength={4} maxLength={60} defaultValue={last?.registrationNumber} />
            </div>
            <Field label="Proof of registration" name="documents" type="file" multiple required accept=".pdf,.png,.jpg,.jpeg" hint="One to three files: PDF, PNG or JPG. Up to 3 MB in total." />
            <Field label="Anything the reviewer should know" name="note" optional rows={3} maxLength={1000} />
          </ActionForm>
        </Section>
      ) : <Notice>An owner of the company account needs to send the documents.</Notice>)}
      {cases.length > 0 && (
        <Section title="History">
          <Table caption="Verification requests" head={["Sent", "Registration", "Status", "Reviewer's note"]} rows={cases.map((c) => ({ key: c.id, cells: [<When key="w" at={c.createdAt} />, `${c.registrationType} ${c.registrationNumber}`, <Status key="s" value={c.status} />, c.decisionNote || "None"] }))} />
        </Section>
      )}
    </>
  );
}
