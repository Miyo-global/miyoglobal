import Link from "next/link";
import { Empty, Filters, LINK, PageHead, Pager, Table, When } from "@/components/portal/ui";
import { listCandidates } from "@/server/recruit/applications";
import { can } from "@/server/recruit/authz";
import { one, pageActor, type Search } from "@/server/recruit/web";

export const metadata = { title: "Candidates" };

export default async function CandidatesPage({ searchParams }: { searchParams: Search }) {
  const actor = await pageActor("miyodesk");
  const sp = await searchParams;
  const q = one(sp, "q");
  const r = await listCandidates(actor, { q, page: Number(one(sp, "page")) });
  return (
    <>
      <PageHead title="Candidates" lead={can(actor, "applications.viewAll") ? undefined : "People who applied for jobs assigned to you."} />
      <Filters q={q} placeholder="Name, email, location or skill" />
      {r.rows.length ? <Table caption="Candidates" head={["Name", "Email", "Location", "Skills", "Updated"]} rows={r.rows.map((c) => ({ key: c.id, cells: [<Link key="l" className={LINK} href={`/miyodesk/applications?q=${encodeURIComponent(c.email)}`}>{c.fullName || "No name yet"}</Link>, c.email, c.location || "Not given", c.skills.slice(0, 5).join(", ") || "Not given", <When key="w" at={c.updatedAt} />] }))} /> : <Empty>{q ? "Nobody matches that search." : "No candidates yet."}</Empty>}
      <Pager page={r.page} total={r.total} path="/miyodesk/candidates" params={{ q }} />
    </>
  );
}
