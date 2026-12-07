import { RoleTable, SectionHeader } from "@/components/ui";
import type { Board } from "@/server/job-board";

/** "Latest roles" board used on the home page, 404 and hubs. */
export function LatestRoles({ board, count = 6, title = "Latest roles", eyebrow = "Latest mandates", index }: { board: Board; count?: number; title?: string; eyebrow?: string; index?: string }) {
  const jobs = board.jobs.slice(0, count);
  return (
    <section className="section ground-cool" aria-labelledby="latest-roles">
      <div className="wrap">
        <SectionHeader id="latest-roles" eyebrow={eyebrow} index={index} title={title} split link={{ href: "/jobs", label: `See all ${board.jobs.length} roles` }} />
        {jobs.length ? <RoleTable jobs={jobs} caption={title} /> : <p className="muted">No roles are listed right now. Register your CV and we will be in touch when a matching role opens.</p>}
      </div>
    </section>
  );
}
