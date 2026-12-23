import Link from "next/link";
import { BTN, Empty, LINK, PageHead, Section, Status, Table, When } from "@/components/portal/ui";
import { can } from "@/server/recruit/authz";
import { dashboard } from "@/server/recruit/desk";
import { pageActor } from "@/server/recruit/web";

export const metadata = { title: "Dashboard" };

export default async function DeskDashboard() {
  const actor = await pageActor("miyodesk");
  const d = await dashboard(actor);
  const all = can(actor, "jobs.viewAll");
  const total = Object.values(d.applications).reduce((a, b) => a + b, 0);
  const figures: [string, number, string][] = [
    ["Published jobs", d.jobs.PUBLISHED ?? 0, "/miyodesk/jobs?status=PUBLISHED"],
    ["Draft jobs", d.jobs.DRAFT ?? 0, "/miyodesk/jobs?status=DRAFT"],
    ["New applications", d.applications.SUBMITTED ?? 0, "/miyodesk/applications?status=SUBMITTED"],
    ["All applications", total, "/miyodesk/applications"],
    [all ? "Requirements to review" : "Requirements assigned to you", all ? (d.requirements.SUBMITTED ?? 0) : Object.values(d.requirements).reduce((a, b) => a + b, 0), all ? "/miyodesk/requirements?status=SUBMITTED" : "/miyodesk/requirements"],
    ...(all ? ([["Companies to verify", d.companies.PENDING ?? 0, "/miyodesk/companies?status=PENDING"]] as [string, number, string][]) : []),
  ];
  const pending = [...d.approvals.map((j) => ({ id: j.id, href: `/miyodesk/jobs/${j.id}`, title: j.title, ref: j.ref, what: "New job", at: j.updatedAt })), ...d.revisions.map((r) => ({ id: r.id, href: `/miyodesk/jobs/${r.jobId}`, title: r.title, ref: r.ref, what: "Change to a published job", at: r.createdAt }))];
  return (
    <>
      <PageHead title="Dashboard" lead={all ? "Everything open across MIYO Desk." : "Your assigned work."}>
        <Link className={BTN.primary} href="/miyodesk/jobs/new">New job</Link>
      </PageHead>
      <ul className="grid grid-cols-2 border-l border-t border-outline-variant md:grid-cols-3">
        {figures.map(([label, n, href]) => (
          <li key={label} className="border-b border-r border-outline-variant">
            <Link href={href} className="flex h-full flex-col gap-1 p-4 hover:bg-surface-container-low sm:p-5">
              <span className="font-headline text-headline-md-mobile tabular-nums text-on-surface">{n}</span>
              <span className="font-body text-body-sm text-on-surface-variant">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="h-6" />
      <Section title={all ? "Waiting for approval" : "Your work waiting for approval"}>
        {pending.length ? <Table caption="Waiting for approval" head={["Job", "Job ID", "What", "Since"]} rows={pending.map((p) => ({ key: p.id, cells: [<Link key="l" className={LINK} href={p.href}>{p.title}</Link>, p.ref, p.what, <When key="w" at={p.at} />] }))} /> : <Empty>Nothing is waiting for approval.</Empty>}
      </Section>
      {can(actor, "audit.view") && (
        <Section title="Recent activity" aside={<Link className={LINK} href="/miyodesk/audit-logs">Open audit logs</Link>}>
          <Table caption="Recent activity" head={["When", "Who", "Action", "Result"]} rows={d.recent.map((e) => ({ key: e.id, cells: [<When key="w" at={e.at} utc />, e.actor, e.action, <Status key="s" value={e.outcome} />] }))} />
        </Section>
      )}
    </>
  );
}
