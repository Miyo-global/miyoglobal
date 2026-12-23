import Link from "next/link";
import { LINK, Status, Table, When } from "@/components/portal/ui";
import { STATUS_LABEL, type myApplications } from "@/server/recruit/applications";

export function ApplicationsTable({ rows }: { rows: Awaited<ReturnType<typeof myApplications>> }) {
  return (
    <Table
      caption="Your applications"
      head={["Role", "Reference", "Applied", "Status"]}
      rows={rows.map((a) => ({
        key: a.id,
        cells: [<Link key="l" className={LINK} href={`/candidate/applications/${a.id}`}>{a.jobTitle ?? "General CV"}</Link>, a.ref, <When key="w" at={a.createdAt} />, <Status key="s" value={a.status} label={STATUS_LABEL[a.status]} />],
      }))}
    />
  );
}
