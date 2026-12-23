import Link from "next/link";
import { Empty, Filters, LINK, PageHead, Pager, Select, Status, Table, When, words } from "@/components/portal/ui";
import { REQUIREMENT_STATUSES } from "@/server/db/recruit-schema";
import { can } from "@/server/recruit/authz";
import { listRequirements } from "@/server/recruit/companies";
import { one, pageActor, type Search } from "@/server/recruit/web";

export const metadata = { title: "Requirements" };

export default async function DeskRequirementsPage({ searchParams }: { searchParams: Search }) {
  const actor = await pageActor("miyodesk");
  const sp = await searchParams;
  const q = one(sp, "q"), status = one(sp, "status");
  const r = await listRequirements(actor, { q, status, page: Number(one(sp, "page")) });
  const all = can(actor, "requirements.manage");
  return (
    <>
      <PageHead title="Requirements" lead={all ? "Hiring briefs sent by companies." : "Hiring briefs assigned to you."} />
      <Filters q={q} placeholder="Role or company">
        <Select label="Status" name="status" all="Any status" value={status} options={REQUIREMENT_STATUSES.filter((s) => s !== "DRAFT").map((s) => [s, words(s)] as const)} />
      </Filters>
      {r.rows.length ? <Table caption="Requirements" head={["Role", "Company", "Openings", "Sent", "Status"]} rows={r.rows.map((x) => ({ key: x.id, cells: [<Link key="l" className={LINK} href={`/miyodesk/requirements/${x.id}`}>{x.content.title}</Link>, x.companyName, x.content.openings, <When key="w" at={x.submittedAt} />, <Status key="s" value={x.status} />] }))} /> : <Empty>{q || status ? "No requirements match those filters." : all ? "No briefs yet." : "No briefs are assigned to you."}</Empty>}
      <Pager page={r.page} total={r.total} path="/miyodesk/requirements" params={{ q, status }} />
    </>
  );
}
