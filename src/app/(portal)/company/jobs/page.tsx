import { Empty, LINK, PageHead, Status, Table, When } from "@/components/portal/ui";
import { companyJobs } from "@/server/recruit/companies";
import { memberActor } from "../member";

export const metadata = { title: "Your jobs" };

export default async function CompanyJobsPage() {
  const rows = await companyJobs(await memberActor());
  return (
    <>
      <PageHead title="Your jobs" lead="Jobs MIYO Desk published from your hiring briefs." />
      {rows.length ? <Table caption="Your jobs" head={["Job", "Job ID", "Location", "Published", "Status"]} rows={rows.map((j) => ({ key: j.id, cells: [j.status === "PUBLISHED" ? <a key="l" className={LINK} href={`/apply?job=${encodeURIComponent(j.ref)}#apply-form`}>{j.title}</a> : j.title, j.ref, j.location, <When key="w" at={j.publishedAt} />, <Status key="s" value={j.status} />] }))} /> : <Empty>No jobs yet. They appear here once MIYO Desk publishes them.</Empty>}
    </>
  );
}
