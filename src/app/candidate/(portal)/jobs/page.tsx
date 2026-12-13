import { toBoardCards } from "@/components/careers/board-cards";
import { JobBoard } from "@/components/careers/JobBoard";
import { appliedJobs, requireCandidate } from "@/server/candidates";
import { getBoard } from "@/server/job-board";

/** Open positions inside the candidate portal: search, filters, Applied badges, and apply without leaving the portal. */
export default async function PortalJobs() {
  const [{ jobs }, applied] = await Promise.all([getBoard(), requireCandidate().then(appliedJobs)]);
  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8">
      <JobBoard jobs={toBoardCards(jobs)} base="/candidate/jobs" applied={applied} />
    </div>
  );
}
