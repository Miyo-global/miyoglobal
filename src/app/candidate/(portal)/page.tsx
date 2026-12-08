import Link from "next/link";
import { AppTable, StatusBadge, linkCls } from "@/components/candidate/AppTable";
import { fmtDate, fmtSlot, fmtUpdated } from "@/lib/portal";
import { getMe } from "@/server/ats";

const lastActive = (iso: string | null) => {
  if (!iso) return null;
  const s = fmtUpdated(iso);
  return s.startsWith("Today") ? "today" : `on ${s}`;
};

export default async function CandidateDashboard() {
  const me = await getMe();
  const active = me.applications.filter((a) => a.status !== "closed").length;
  const first = me.profile.fullName.trim().split(/\s+/)[0];
  const stats: [number, string][] = [
    [me.stats.total, "Total Applications"],
    [me.stats.underReview, "Under Review"],
    [me.stats.shortlisted, "Shortlisted"],
    [me.stats.interviews, "Interviews Scheduled"],
    [me.stats.offers, "Offers Received"],
    [me.stats.closed, "Applications Closed"],
  ];
  const seen = lastActive(me.lastActiveAt);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">Welcome back, {first}</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Profile completion: <strong className="text-on-surface">{me.completion}%</strong>
            {seen && ` · Last active ${seen}`}
          </p>
        </div>
        <Link href="/careers" className="inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-90">
          Browse Open Positions
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map(([n, label]) => (
          <div key={label} className="p-5 rounded-lg bg-surface border border-outline-variant flex flex-col gap-1">
            <span className="font-headline text-headline-sm text-on-surface tabular-nums">{n}</span>
            <span className="font-body text-body-sm text-on-surface-variant">{label}</span>
          </div>
        ))}
      </div>

      <AppTable
        title="My Applications"
        count={`${active} active application${active === 1 ? "" : "s"}`}
        head={["Application ID", "Job Title", "Applied Date", "Current Status", "Last Updated", "Action"]}
        empty="No applications yet."
        rows={me.applications.map((a) => ({
          key: a.id,
          cells: [
            a.code,
            <span key="t" className="text-on-surface">
              {a.title} <span className="text-on-surface-variant">({a.ref})</span>
            </span>,
            <span key="d" className="text-on-surface-variant">{fmtDate(a.appliedAt)}</span>,
            <StatusBadge key="s" status={a.status} label={a.statusLabel} />,
            <span key="u" className="text-on-surface-variant">{fmtUpdated(a.updatedAt)}</span>,
            <Link key="l" href={`/candidate/applications/${a.id}`} className={linkCls}>
              {a.status === "offer" ? "Review Offer" : "View Details"}
            </Link>,
          ],
        }))}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-4">
          <h2 className="font-headline text-title-lg text-on-surface">Upcoming Interviews</h2>
          {me.interviews.length ? (
            me.interviews.map((i) => (
              <div key={i.id} className="p-4 rounded-DEFAULT bg-surface-container-low border border-outline-variant flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-headline text-title-md text-on-surface">{i.title}</span>
                  <span className="font-label text-label-sm text-on-surface-variant">{fmtSlot(i.startsAt)}</span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {me.applications.find((a) => a.id === i.applicationId)?.title ?? i.ref} ({i.ref}) · {i.joinUrl ? "Video Link Ready" : i.mode}
                </p>
                <Link href={`/candidate/applications/${i.applicationId}`} className={`${linkCls} self-start`}>
                  View meeting link &amp; prep
                </Link>
              </div>
            ))
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">No upcoming interviews.</p>
          )}
        </section>
        <section className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-4">
          <h2 className="font-headline text-title-lg text-on-surface">Recent Notifications</h2>
          {me.notifications.length ? (
            <ul className="flex flex-col gap-3 font-body text-body-sm">
              {me.notifications.map((n) => (
                <li key={n.id} className="p-3 rounded-DEFAULT bg-surface-container-low border border-outline-variant text-on-surface-variant">
                  {n.text}
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">No notifications.</p>
          )}
        </section>
      </div>
    </div>
  );
}
