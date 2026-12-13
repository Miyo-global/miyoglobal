import { notFound } from "next/navigation";
import { JobDetail, loadJobView } from "@/components/careers/JobDetail";

export default async function PortalJob({ params }: { params: Promise<{ slug: string }> }) {
  const v = await loadJobView((await params).slug);
  if (!v) notFound();
  return (
    <div className="-my-10">
      <JobDetail v={v} base="/candidate/jobs" crumb="Open Positions" referHref={`/referrals?job=${encodeURIComponent(v.job.ref)}`} />
    </div>
  );
}
