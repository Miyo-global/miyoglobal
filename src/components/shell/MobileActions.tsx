import Link from "next/link";

/** Pinned bottom bar on small screens with the two persistent actions. Hidden where a page pins its own bar (job detail). */
export function MobileActions() {
  return (
    <div className="mobile-actions" aria-label="Quick actions" role="region">
      <Link className="btn btn-secondary" href="/jobs">
        <span>Search jobs</span>
      </Link>
      <Link className="btn btn-primary" href="/employers/request-talent">
        <span>Request talent</span>
      </Link>
    </div>
  );
}
