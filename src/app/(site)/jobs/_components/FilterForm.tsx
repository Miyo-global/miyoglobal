import Link from "next/link";
import Form from "next/form";
import { CITIES, LEVELS, SECTORS, TYPES, filterJobs, type Job, type JobFilters } from "@/lib/jobs";

type Facet = "sector" | "location" | "type" | "level";

/** Count for each option of a facet, given every other active filter (so the numbers predict the result). */
function facetCounts(jobs: Job[], f: JobFilters, facet: Facet, slugs: readonly string[]) {
  const base = { ...f, [facet]: undefined, sort: "newest" as const, page: 1 };
  return new Map(slugs.map((s) => [s, filterJobs(jobs, { ...base, [facet]: s }).length]));
}

function Group({ id, legend, facet, options, f, jobs }: { id: string; legend: string; facet: Facet; options: readonly { slug: string; name: string }[]; f: JobFilters; jobs: Job[] }) {
  const counts = facetCounts(jobs, f, facet, options.map((o) => o.slug));
  const current = f[facet] ?? "";
  // Hide options with no roles unless selected, so long lists (cities) stay short.
  const shown = options.filter((o) => (counts.get(o.slug) ?? 0) > 0 || o.slug === current);
  return (
    <fieldset className="jobs-facet">
      <legend className="mono jobs-facet-legend">{legend}</legend>
      <ul role="list" className="jobs-facet-list">
        <li>
          <input type="radio" id={`${id}-${facet}-any`} name={facet} value="" defaultChecked={!current} className="jobs-radio" />
          <label htmlFor={`${id}-${facet}-any`}>
            <span>Any</span>
          </label>
        </li>
        {shown.map((o) => (
          <li key={o.slug}>
            <input type="radio" id={`${id}-${facet}-${o.slug}`} name={facet} value={o.slug} defaultChecked={current === o.slug} className="jobs-radio" />
            <label htmlFor={`${id}-${facet}-${o.slug}`}>
              <span>{o.name}</span>
              <span className="num jobs-facet-count">{counts.get(o.slug) ?? 0}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

/** GET form to /jobs: works without JavaScript; next/form turns submits into client navigations when JS is on. */
export function FilterForm({ id, f, jobs }: { id: string; f: JobFilters; jobs: Job[] }) {
  return (
    <Form action="/jobs" className="jobs-filters" aria-label="Filter roles" id={`${id}-form`}>
      <div className="field jobs-q">
        <label htmlFor={`${id}-q`} className="mono jobs-facet-legend">
          Role or skill
        </label>
        <input id={`${id}-q`} name="q" type="search" defaultValue={f.q} placeholder="e.g. Workday, data engineer" autoComplete="off" maxLength={80} />
      </div>
      <Group id={id} legend="Sector" facet="sector" options={SECTORS} f={f} jobs={jobs} />
      <Group id={id} legend="Location" facet="location" options={CITIES} f={f} jobs={jobs} />
      <Group id={id} legend="Type" facet="type" options={TYPES} f={f} jobs={jobs} />
      <Group id={id} legend="Level" facet="level" options={LEVELS} f={f} jobs={jobs} />
      {f.sort === "relevance" && <input type="hidden" name="sort" value="relevance" />}
      <div className="jobs-filters-actions">
        <button type="submit" className="btn btn-primary">
          <span>Show roles</span>
        </button>
        <Link href="/jobs" className="link small">
          Clear all
        </Link>
      </div>
    </Form>
  );
}
