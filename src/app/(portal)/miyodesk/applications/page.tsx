import Link from "next/link";
import { BTN, Empty, Filters, LINK, PageHead, Pager, Select, Status, Table, When } from "@/components/portal/ui";
import { APPLICATION_STATUSES } from "@/server/db/recruit-schema";
import { listApplications, STATUS_LABEL } from "@/server/recruit/applications";
import { can } from "@/server/recruit/authz";
import { one, pageActor, type Search } from "@/server/recruit/web";

export const metadata = { title: "Applications" };

export default async function DeskApplicationsPage({ searchParams }: { searchParams: Search }) {
  const actor = await pageActor("miyodesk");
  const sp = await searchParams;
  const q = one(sp, "q"), status = one(sp, "status"), job = one(sp, "job");
  const r = await listApplications(actor, { q, status, jobId: job, page: Number(one(sp, "page")) });
  const params = new URLSearchParams(Object.entries({ q, status, job }).filter((e): e is [string, string] => Boolean(e[1])));
  return (
    <>
      <PageHead title="Applications" lead={can(actor, "applications.viewAll") ? undefined : "Applications for jobs assigned to you."}>
        {can(actor, "applications.export") && r.total > 0 && <a className={BTN.secondary} href={`/api/recruit/export?${params}`}>Export CSV</a>}
      </PageHead>
      <Filters q={q} placeholder="Name, email, reference or job">
        {job && <input type="hidden" name="job" value={job} />}
        <Select label="Status" name="status" all="Any status" value={status} options={APPLICATION_STATUSES.map((s) => [s, STATUS_LABEL[s]] as const)} />
      </Filters>
      {job && <p className="pb-4 font-body text-body-sm">Showing one job only. <Link className={LINK} href="/miyodesk/applications">Show all</Link></p>}
      {r.rows.length ? <Table caption="Applications" head={["Candidate", "Job", "Reference", "Applied", "Status"]} rows={r.rows.map((a) => ({ key: a.id, cells: [<Link key="l" className={LINK} href={`/miyodesk/applications/${a.id}`}>{a.fullName}</Link>, a.jobTitle ? `${a.jobTitle} (${a.jobRef})` : "General CV", a.ref, <When key="w" at={a.createdAt} />, <Status key="s" value={a.status} label={STATUS_LABEL[a.status]} />] }))} /> : <Empty>{q || status || job ? "No applications match those filters." : "No applications yet."}</Empty>}
      <Pager page={r.page} total={r.total} path="/miyodesk/applications" params={{ q, status, job }} />
    </>
  );
}
