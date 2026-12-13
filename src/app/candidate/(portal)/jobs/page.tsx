import { toBoardCards } from "@/components/careers/board-cards";
import { JobBoard } from "@/components/careers/JobBoard";
import { getBoard } from "@/server/job-board";

/** Open positions inside the candidate portal, so a signed-in candidate never leaves it to browse or apply. */
export default async function PortalJobs() {
  const { jobs } = await getBoard();
  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8">
      <JobBoard jobs={toBoardCards(jobs)} base="/candidate/jobs" />
    </div>
  );
}
