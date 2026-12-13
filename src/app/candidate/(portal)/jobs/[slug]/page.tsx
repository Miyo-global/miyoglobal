import { notFound } from "next/navigation";
import { JobDetail, loadJobView } from "@/components/careers/JobDetail";
import { appliedJobs, requireCandidate } from "@/server/candidates";

export default async function PortalJob({ params }: { params: Promise<{ slug: string }> }) {
  const v = await loadJobView((await params).slug);
  if (!v) notFound();
  const applied = (await appliedJobs(await requireCandidate()))[v.job.ref] ?? null;
  return (
    <div className="-my-10">
      <JobDetail v={v} base="/candidate/jobs" crumb="Open Positions" referHref={`/referrals?job=${encodeURIComponent(v.job.ref)}`} applied={applied} />
    </div>
  );
}
