import Link from "next/link";
import { SECTORS } from "@/lib/jobs";
import { BTN, Empty, Filters, LINK, PageHead, Pager, Select, Status, Table, When, words } from "@/components/portal/ui";
import { JOB_STATUSES } from "@/server/db/recruit-schema";
import { can } from "@/server/recruit/authz";
import { listJobs, today } from "@/server/recruit/jobs";
import { listManagers } from "@/server/recruit/staff";
import { one, pageActor, type Search } from "@/server/recruit/web";

export const metadata = { title: "Jobs" };

export default async function JobsPage({ searchParams }: { searchParams: Search }) {
  const actor = await pageActor("miyodesk");
  const sp = await searchParams;
  const f = { q: one(sp, "q"), status: one(sp, "status"), sector: one(sp, "sector"), managerId: one(sp, "manager") };
  const all = can(actor, "jobs.viewAll");
  const [r, managers] = await Promise.all([listJobs(actor, { ...f, page: Number(one(sp, "page")) }), all ? listManagers(actor) : []]);
  return (
    <>
      <PageHead title="Jobs" lead={all ? undefined : "Jobs assigned to you."}>
        <Link className={BTN.primary} href="/miyodesk/jobs/new">New job</Link>
      </PageHead>
      <Filters q={f.q} placeholder="Title, job ID or location">
        <Select label="Status" name="status" all="Any status" value={f.status} options={JOB_STATUSES.map((s) => [s, words(s)] as const)} />
        <Select label="Sector" name="sector" all="Any sector" value={f.sector} options={SECTORS.map((s) => [s.slug, s.name] as const)} />
        {all && <Select label="Manager" name="manager" all="Anyone" value={f.managerId} options={managers.map((m) => [m.id, m.name] as const)} />}
      </Filters>
      {r.rows.length ? (
        <Table
          caption="Jobs"
          head={["Job", "Job ID", "Location", ...(all ? ["Manager"] : []), "Applications", "Updated", "Status"]}
          rows={r.rows.map((j) => ({
            key: j.id,
            cells: [
              <Link key="l" className={LINK} href={`/miyodesk/jobs/${j.id}`}>{j.title}</Link>, j.ref, j.location || "Not set", ...(all ? [j.managerName ?? "Unassigned"] : []), j.applications, <When key="w" at={j.updatedAt} />,
              <span key="s" className="flex flex-wrap justify-end gap-1.5 md:justify-start"><Status value={j.status} />{j.pendingRevision && <Status value="PENDING" label="Change waiting" />}{j.status === "PUBLISHED" && j.deadline && j.deadline < today() && <Status value="REJECTED" label="Past deadline" />}</span>,
            ],
          }))}
        />
      ) : <Empty>{Object.values(f).some(Boolean) ? "No jobs match those filters." : all ? "No jobs yet. Create one, or import the current public jobs." : "No jobs are assigned to you yet. You can create a draft."}</Empty>}
      <Pager page={r.page} total={r.total} path="/miyodesk/jobs" params={{ q: f.q, status: f.status, sector: f.sector, manager: f.managerId }} />
    </>
  );
}
