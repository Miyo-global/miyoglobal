import { Skeleton } from "@/components/ui";
import "@/styles/pages/jobs.css";

/** Streaming placeholder for /jobs and the hubs while the board loads. */
export default function Loading() {
  return (
    <section className="section jobs-loading">
      <div className="wrap">
        <div className="jobs-layout">
          <div className="jobs-rail">
            <Skeleton lines={8} label="Loading filters" />
          </div>
          <div className="jobs-results">
            <Skeleton lines={2} label="Loading roles" />
            <div className="jobs-loading-rows" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} className="jobs-loading-row" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
