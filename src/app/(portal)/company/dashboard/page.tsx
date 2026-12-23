import Link from "next/link";
import { BTN, Empty, LINK, Notice, PageHead, Section, Status, Table, When } from "@/components/portal/ui";
import { companyJobs, listRequirements, myCompany } from "@/server/recruit/companies";
import { memberActor } from "../member";

export const metadata = { title: "Dashboard" };

export default async function CompanyDashboard() {
  const actor = await memberActor();
  const [{ company, members, memberRole }, reqs, jobs] = await Promise.all([myCompany(actor), listRequirements(actor), companyJobs(actor)]);
  const waiting = members.filter((m) => m.status === "REQUESTED").length;
  return (
    <>
      <PageHead title={company.displayName} lead={<Status value={company.status} label={{ UNVERIFIED: "Not verified yet", PENDING: "Verification in review", VERIFIED: "Verified", REJECTED: "Verification needs changes" }[company.status]} />}>
        <Link className={BTN.primary} href="/company/requirements/new">Write a hiring brief</Link>
      </PageHead>
      <div className="flex flex-col gap-3 pb-6 empty:hidden">
        {(company.status === "UNVERIFIED" || company.status === "REJECTED") && <Notice>You can draft briefs now. To send one to MIYO Desk, <Link className="underline" href="/company/verification">verify your company</Link> first.</Notice>}
        {waiting > 0 && memberRole === "OWNER" && <Notice>{waiting} {waiting === 1 ? "person is" : "people are"} asking to join. <Link className="underline" href="/company/profile">Review requests</Link></Notice>}
      </div>
      <Section title="Hiring briefs" aside={reqs.total > 5 && <Link className={LINK} href="/company/requirements">See all {reqs.total}</Link>}>
        {reqs.rows.length ? <Table caption="Recent hiring briefs" head={["Role", "Openings", "Updated", "Status"]} rows={reqs.rows.slice(0, 5).map((r) => ({ key: r.id, cells: [<Link key="l" className={LINK} href={`/company/requirements/${r.id}`}>{r.content.title}</Link>, r.content.openings, <When key="w" at={r.updatedAt} />, <Status key="s" value={r.status} />] }))} /> : <Empty>No briefs yet. Tell us who you need and our desk takes it from there.</Empty>}
      </Section>
      <Section title="Jobs we are running for you" aside={<Link className={LINK} href="/company/jobs">See jobs</Link>}>
        <p className="font-body text-body-md text-on-surface-variant">{jobs.length ? `${jobs.filter((j) => j.status === "PUBLISHED").length} published, ${jobs.filter((j) => j.status === "CLOSED").length} closed.` : "None yet. Jobs appear here once MIYO Desk publishes them."}</p>
      </Section>
    </>
  );
}
