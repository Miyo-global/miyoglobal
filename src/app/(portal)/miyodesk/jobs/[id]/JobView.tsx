import type { JobContent } from "@/server/db/recruit-schema";
import { parseBody } from "@/lib/jobs";
import { toPublicJob } from "@/server/recruit/jobs";

/** The job as candidates see it, built from the same public data as the Apply page. */
export function JobView({ job }: { job: { id: string; ref: string; slug: string; content: JobContent; publishedAt: Date | null } }) {
  const p = toPublicJob(job);
  return (
    <article className="flex max-w-prose flex-col gap-4 font-body text-body-md text-on-surface">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-body-sm text-on-surface-variant">
        {[p.location, ...(p.facts ?? []), `Job ID ${p.ref}`].map((f) => <li key={f}>{f}</li>)}
      </ul>
      {parseBody(job.content.description).map((b, i) => b.kind === "h" ? <h3 key={i} className="font-headline text-title-md">{b.text}</h3> : b.kind === "ul" ? <ul key={i} className="list-disc pl-5">{b.items.map((t, j) => <li key={j}>{t}</li>)}</ul> : <p key={i} className="break-words">{b.text}</p>)}
      {([["Responsibilities", p.responsibilities], ["Requirements", p.requirements]] as const).map(([h, items]) => items.length > 0 && (
        <div key={h}>
          <h3 className="font-headline text-title-md">{h}</h3>
          <ul className="list-disc pl-5">{items.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      ))}
    </article>
  );
}
