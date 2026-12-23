import Link from "next/link";
import { Empty, Filters, LINK, PageHead, Pager, Select, Status, Table, When, words } from "@/components/portal/ui";
import { COMPANY_STATUSES } from "@/server/db/recruit-schema";
import { listCompanies } from "@/server/recruit/companies";
import { one, orNotFound, pageActor, type Search } from "@/server/recruit/web";

export const metadata = { title: "Companies" };

export default async function CompaniesPage({ searchParams }: { searchParams: Search }) {
  const actor = await pageActor("miyodesk");
  const sp = await searchParams;
  const q = one(sp, "q"), status = one(sp, "status");
  const r = await orNotFound(listCompanies(actor, { q, status, page: Number(one(sp, "page")) }));
  return (
    <>
      <PageHead title="Companies" />
      <Filters q={q} placeholder="Name or domain">
        <Select label="Verification" name="status" all="Any" value={status} options={COMPANY_STATUSES.map((s) => [s, words(s)] as const)} />
      </Filters>
      {r.rows.length ? <Table caption="Companies" head={["Company", "Domain", "City", "Updated", "Verification"]} rows={r.rows.map((c) => ({ key: c.id, cells: [<Link key="l" className={LINK} href={`/miyodesk/companies/${c.id}`}>{c.displayName}</Link>, c.domain, c.city || "Not given", <When key="w" at={c.updatedAt} />, <Status key="s" value={c.status} />] }))} /> : <Empty>{q || status ? "No companies match those filters." : "No companies yet."}</Empty>}
      <Pager page={r.page} total={r.total} path="/miyodesk/companies" params={{ q, status }} />
    </>
  );
}
