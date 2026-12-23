import Link from "next/link";
import { Diff } from "@/components/portal/Diff";
import { BTN, Empty, Facts, Field, Filters, LINK, PageHead, Select, Status, When, words } from "@/components/portal/ui";
import { auditOptions, searchAudit } from "@/server/recruit/desk";
import { one, orNotFound, pageActor, type Search } from "@/server/recruit/web";

export const metadata = { title: "Audit logs" };

export default async function AuditPage({ searchParams }: { searchParams: Search }) {
  const actor = await pageActor("miyodesk");
  const sp = await searchParams;
  const f = { q: one(sp, "q"), from: one(sp, "from"), to: one(sp, "to"), actor: one(sp, "actor"), role: one(sp, "role"), action: one(sp, "action"), resource: one(sp, "resource"), id: one(sp, "id") };
  const [r, o] = await orNotFound(Promise.all([searchAudit(actor, { ...f, resourceId: f.id, before: Number(one(sp, "before")) || undefined }), auditOptions(actor)]));
  const older = new URLSearchParams([...Object.entries(f), ["before", String(r.next)]].filter((e): e is [string, string] => Boolean(e[1])));
  const opt = (v: string[]) => v.map((x) => [x, x] as const);
  return (
    <>
      <PageHead title="Audit logs" lead="Every recorded action, newest first. Entries cannot be changed or deleted. Times are UTC." />
      <Filters q={f.q} placeholder="Person, action, job ID or request ID">
        <Field label="From" name="from" type="date" defaultValue={f.from} />
        <Field label="To" name="to" type="date" defaultValue={f.to} />
        <Field label="Person" name="actor" placeholder="Email" defaultValue={f.actor} />
        <Select label="Role" name="role" all="Any role" value={f.role} options={o.roles.map((x) => [x, words(x)] as const)} />
        <Select label="Action" name="action" all="Any action" value={f.action} options={opt(o.actions)} />
        <Select label="Resource" name="resource" all="Any resource" value={f.resource} options={opt(o.resources)} />
        {f.id && <input type="hidden" name="id" value={f.id} />}
      </Filters>
      {(f.id || one(sp, "before")) && <p className="pb-4 font-body text-body-sm">{f.id ? "Showing the history of one record. " : ""}<Link className={LINK} href="/miyodesk/audit-logs">Show everything from the newest</Link></p>}
      {r.rows.length ? (
        <ol className="border-t border-outline-variant">
          {r.rows.map((e) => (
            <li key={e.id} className="border-b border-outline-variant">
              <details className="group">
                <summary className="grid cursor-pointer grid-cols-1 gap-x-4 gap-y-1 py-3 font-body text-body-sm hover:bg-surface-container-low md:grid-cols-[190px_minmax(0,1.2fr)_minmax(0,1.2fr)_auto] md:items-center">
                  <span className="tabular-nums text-on-surface-variant"><When at={e.at} utc /></span>
                  <span className="min-w-0 break-words text-on-surface">{e.actorLabel} <span className="text-on-surface-variant">({words(e.actorRole)})</span></span>
                  <span className="min-w-0 break-words font-semibold text-on-surface">{e.action}{typeof e.metadata.ref === "string" && <span className="font-normal text-on-surface-variant"> {e.metadata.ref}</span>}</span>
                  <span><Status value={e.outcome} /></span>
                </summary>
                <div className="flex flex-col gap-5 pb-5 pt-2">
                  <Diff fields={e.changedFields} before={e.before} after={e.after} />
                  <Facts items={[["Resource", `${e.resourceType} ${e.resourceId}`.trim()], ["Actor ID", e.actorId ?? "None"], ["Request ID", e.requestId], ["Event ID", e.id], ...Object.entries(e.metadata).map(([k, v]) => [words(k), typeof v === "object" ? JSON.stringify(v) : String(v)] as [string, string])]} />
                  {e.resourceId && e.resourceId !== f.id && <Link className={LINK} href={`/miyodesk/audit-logs?resource=${encodeURIComponent(e.resourceType)}&id=${encodeURIComponent(e.resourceId)}`}>Full history of this {e.resourceType.replaceAll("_", " ")}</Link>}
                </div>
              </details>
            </li>
          ))}
        </ol>
      ) : <Empty>No events match those filters.</Empty>}
      {r.next && <div className="pt-5"><Link className={BTN.secondary} href={`/miyodesk/audit-logs?${older}`}>Older events</Link></div>}
    </>
  );
}
