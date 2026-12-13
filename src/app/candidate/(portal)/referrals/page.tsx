import { AppTable, StatusBadge } from "@/components/candidate/AppTable";
import { fmtDate } from "@/lib/portal";
import { listReferrals, requireCandidate } from "@/server/candidates";

export default async function CandidateReferrals() {
  const list = await listReferrals(await requireCandidate());
  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
      <AppTable
        title="My Referrals"
        count={`${list.length} referral${list.length === 1 ? "" : "s"}`}
        head={["Candidate", "Job Title", "Referred Date", "Current Status"]}
        empty="No referrals yet."
        rows={list.map((x) => ({
          key: x.id,
          cells: [
            x.candidate,
            <span key="t" className="text-on-surface">
              {x.title}{" "}
              <span className="text-on-surface-variant">({x.ref})</span>
            </span>,
            <span key="d" className="text-on-surface-variant">
              {fmtDate(x.referredAt)}
            </span>,
            <StatusBadge key="s" status={x.status} label={x.statusLabel} />,
          ],
        }))}
      />
    </div>
  );
}
