import Link from "next/link";
import { BTN, Empty, Filters, LINK, PageHead, Pager, Select, Status, Table, When, words } from "@/components/portal/ui";
import { REQUIREMENT_STATUSES } from "@/server/db/recruit-schema";
import { listRequirements } from "@/server/recruit/companies";
import { one, type Search } from "@/server/recruit/web";
import { memberActor } from "../member";

export const metadata = { title: "Hiring briefs" };

export default async function RequirementsPage({ searchParams }: { searchParams: Search }) {
  const actor = await memberActor();
  const sp = await searchParams;
  const q = one(sp, "q"), status = one(sp, "status");
  const r = await listRequirements(actor, { q, status, page: Number(one(sp, "page")) });
  return (
    <>
      <PageHead title="Hiring briefs" lead="A brief is a request to our desk. We review it and publish the job for you.">
        <Link className={BTN.primary} href="/company/requirements/new">Write a hiring brief</Link>
      </PageHead>
      <Filters q={q} placeholder="Role title">
        <Select label="Status" name="status" all="Any status" value={status} options={REQUIREMENT_STATUSES.map((s) => [s, words(s)] as const)} />
      </Filters>
      {r.rows.length ? <Table caption="Hiring briefs" head={["Role", "Openings", "Location", "Updated", "Status"]} rows={r.rows.map((x) => ({ key: x.id, cells: [<Link key="l" className={LINK} href={`/company/requirements/${x.id}`}>{x.content.title}</Link>, x.content.openings, x.content.location || "Not set", <When key="w" at={x.updatedAt} />, <Status key="s" value={x.status} />] }))} /> : <Empty>{q || status ? "No briefs match those filters." : "No briefs yet."}</Empty>}
      <Pager page={r.page} total={r.total} path="/company/requirements" params={{ q, status }} />
    </>
  );
}
