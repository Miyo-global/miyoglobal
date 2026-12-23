import Link from "next/link";
import { ApplicationsTable } from "../ApplicationsTable";
import { BTN, Empty, PageHead } from "@/components/portal/ui";
import { myApplications } from "@/server/recruit/applications";
import { pageActor } from "@/server/recruit/web";

export const metadata = { title: "Applications" };

export default async function ApplicationsPage() {
  const rows = await myApplications(await pageActor("candidate"));
  return (
    <>
      <PageHead title="Applications">
        <Link href="/apply" className={BTN.primary}>Browse open jobs</Link>
      </PageHead>
      {rows.length ? <ApplicationsTable rows={rows} /> : <Empty>You have not applied for anything yet.</Empty>}
    </>
  );
}
