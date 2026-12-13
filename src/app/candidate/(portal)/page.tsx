import Link from "next/link";
import { AppTable, StatusBadge } from "@/components/candidate/AppTable";
import { fmtDate, fmtUpdated } from "@/lib/portal";
import { getMe } from "@/server/candidates";
import { getBoard } from "@/server/job-board";

const lastActive = (iso: string | null) => {
  if (!iso) return null;
  const s = fmtUpdated(iso);
  return s.startsWith("Today") ? "today" : `on ${s}`;
};

export default async function CandidateDashboard() {
  const [me, { jobs }] = await Promise.all([getMe(), getBoard()]);
  const slugOf = new Map(jobs.map((j) => [j.ref, j.slug]));
  const first = me.profile.fullName.trim().split(/\s+/)[0];
  const stats: [string, string, string][] = [
    [String(me.stats.total), "Applications Submitted", "/candidate#applications"],
    [String(me.referralCount), "Referrals Made", "/candidate/referrals"],
    [String(me.documentCount), "Documents on File", "/candidate/profile"],
    [`${me.completion}%`, "Profile Complete", "/candidate/profile"],
  ];
  const seen = lastActive(me.lastActiveAt);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">
            Welcome back, {first}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Profile completion:{" "}
            <strong className="text-on-surface">{me.completion}%</strong>
            {seen && ` · Last active ${seen}`}
          </p>
        </div>
        <Link
          href="/candidate/jobs"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-90"
        >
          Browse Open Positions
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(([n, label, href]) => (
          <Link
            key={label}
            href={href}
            className="p-5 rounded-lg bg-surface border border-outline-variant flex flex-col gap-1 hover:border-outline"
          >
            <span className="font-headline text-headline-sm text-on-surface tabular-nums">
              {n}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {label}
            </span>
          </Link>
        ))}
      </div>

      <AppTable
        id="applications"
        title="My Applications"
        count={`${me.stats.total} application${me.stats.total === 1 ? "" : "s"}`}
        head={["Application ID", "Job Title", "Applied Date", "Status"]}
        empty="No applications yet. Browse open positions to apply."
        rows={me.applications.map((a) => ({
          key: a.id,
          cells: [
            a.code,
            <span key="t" className="text-on-surface">
              {slugOf.get(a.ref) ? (
                <Link href={`/candidate/jobs/${slugOf.get(a.ref)}`} className="hover:underline">
                  {a.title}
                </Link>
              ) : (
                a.title
              )}{" "}
              <span className="text-on-surface-variant">({a.ref})</span>
            </span>,
            <span key="d" className="text-on-surface-variant">
              {fmtDate(a.appliedAt)}
            </span>,
            <StatusBadge key="s" status={a.status} label={a.statusLabel} />,
          ],
        }))}
      />

      <p className="font-body text-body-sm text-on-surface-variant">
        Our recruitment team reviews every application. If your profile fits a
        role, a recruiter will contact you by email or phone.
      </p>
    </div>
  );
}
