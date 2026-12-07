import Link from "next/link";
import { postedLabel, sectorName, typeName, type Job } from "@/lib/jobs";
import { SampleBadge } from "./SampleBadge";

/** Desktop job table (becomes stacked cards under 768px via CSS). */
export function RoleTable({ jobs, caption, showSector = true }: { jobs: Job[]; caption: string; showSector?: boolean }) {
  return (
    <div className="role-table-wrap">
      <table className="role-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="mono">
            <th scope="col">Ref</th>
            <th scope="col">Role</th>
            {showSector && <th scope="col">Sector</th>}
            <th scope="col">Location</th>
            <th scope="col">Type</th>
            <th scope="col">Posted</th>
            <th scope="col">
              <span className="sr-only">Link</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((j) => (
            <RoleRow key={j.id} job={j} showSector={showSector} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RoleRow({ job, showSector = true }: { job: Job; showSector?: boolean }) {
  return (
    <tr className="role-row">
      <td className="mono role-ref" data-label="Ref">
        {job.ref}
      </td>
      <th scope="row" className="role-title">
        <Link href={`/jobs/${job.slug}`}>{job.title}</Link>
        {job.isSample && <SampleBadge />}
      </th>
      {showSector && <td data-label="Sector">{sectorName(job.sector)}</td>}
      <td data-label="Location">{job.location}</td>
      <td data-label="Type">{typeName(job.type)}</td>
      <td className="mono" data-label="Posted">
        {postedLabel(job.postedAt)}
      </td>
      <td className="role-go">
        <Link href={`/jobs/${job.slug}`} className="link link-gold" aria-label={`View role: ${job.title}`}>
          View role
        </Link>
      </td>
    </tr>
  );
}

/** Compact role card (home board, mobile lists). */
export function RoleCard({ job, headingLevel = 3 }: { job: Job; headingLevel?: 3 | 4 }) {
  const H = headingLevel === 3 ? "h3" : "h4";
  return (
    <article className="role-card">
      <p className="mono role-card-meta">
        <span>{job.ref}</span>
        {job.isSample && <SampleBadge />}
      </p>
      <H className="role-card-title">
        <Link href={`/jobs/${job.slug}`}>{job.title}</Link>
      </H>
      <p className="small muted">
        {job.location} · {typeName(job.type)}
      </p>
    </article>
  );
}
