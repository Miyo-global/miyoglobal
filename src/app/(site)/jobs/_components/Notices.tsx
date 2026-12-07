import { Callout, SampleBadge } from "@/components/ui";
import { JOBS_COPY } from "@/content/jobs";
import type { Board } from "@/server/job-board";
import type { Job } from "@/lib/jobs";

/** Sample banner (when any listed role is sample) and a plain note when the live sheet could not be read. */
export function BoardNotices({ board, listed }: { board: Board; listed: Job[] }) {
  const unavailable = !board.live && board.real === 0;
  const sample = listed.some((j) => j.isSample);
  if (!unavailable && !sample) return null;
  return (
    <div className="jobs-notices">
      {unavailable && (
        <Callout title={JOBS_COPY.unavailable} tone="info">
          <p>{JOBS_COPY.unavailableText}</p>
        </Callout>
      )}
      {sample && (
        <p className="jobs-sample-banner" role="note">
          <SampleBadge />
          <span>
            <strong>{JOBS_COPY.sampleBanner}</strong> <span className="muted">{JOBS_COPY.sampleBannerText}</span>
          </span>
        </p>
      )}
    </div>
  );
}
