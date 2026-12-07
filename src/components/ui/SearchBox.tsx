import { CITIES } from "@/lib/jobs";

/** Role + location search that submits to /jobs as a plain GET form (works without JavaScript). */
export function SearchBox({ count, onNavy, idPrefix = "search", defaults }: { count: number; onNavy?: boolean; idPrefix?: string; defaults?: { q?: string; location?: string } }) {
  return (
    <form action="/jobs" method="get" role="search" aria-label="Search jobs" className={`searchbox${onNavy ? " searchbox-on-navy" : ""}`} data-event="cta_search_jobs">
      <div className="searchbox-field">
        <label htmlFor={`${idPrefix}-q`} className="mono">
          Role or skill
        </label>
        <input id={`${idPrefix}-q`} name="q" type="search" placeholder="e.g. Data engineer, Workday" defaultValue={defaults?.q} autoComplete="off" />
      </div>
      <div className="searchbox-field">
        <label htmlFor={`${idPrefix}-loc`} className="mono">
          Location
        </label>
        <select id={`${idPrefix}-loc`} name="location" defaultValue={defaults?.location ?? ""}>
          <option value="">Any location</option>
          {CITIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className={`btn ${onNavy ? "btn-on-navy" : "btn-primary"} searchbox-submit`}>
        <span>
          Search <span className="num">{count}</span> roles
        </span>
      </button>
    </form>
  );
}
