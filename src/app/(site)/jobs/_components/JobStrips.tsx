import Link from "next/link";
import { CITIES, SECTORS, countBy, type Job } from "@/lib/jobs";
import { JOBS_COPY } from "@/content/jobs";

/** "Roles by sector" and "Roles by city": crawlable links to the clean hubs, with counts. */
export function JobStrips({ jobs }: { jobs: Job[] }) {
  const bySector = countBy(jobs, (j) => j.sector);
  const byCity = countBy(jobs, (j) => j.cities);
  const sectors = SECTORS.filter((s) => bySector.get(s.slug));
  const cities = CITIES.filter((c) => byCity.get(c.slug)).sort((a, b) => (byCity.get(b.slug) ?? 0) - (byCity.get(a.slug) ?? 0));
  if (!sectors.length && !cities.length) return null;
  return (
    <section className="section ground-cool jobs-strips" aria-labelledby="jobs-strips-title">
      <div className="wrap">
        <h2 id="jobs-strips-title" className="sr-only">
          Browse roles
        </h2>
        <div className="grid split-5-7 jobs-strips-grid">
          <div>
            <h3 className="mono jobs-strip-title">{JOBS_COPY.bySector}</h3>
            <ul role="list" className="jobs-strip">
              {sectors.map((s) => (
                <li key={s.slug}>
                  <Link href={`/jobs/sector/${s.slug}`}>
                    <span>{s.name}</span>
                    <span className="num">{bySector.get(s.slug)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mono jobs-strip-title">{JOBS_COPY.byCity}</h3>
            <ul role="list" className="jobs-strip jobs-strip-cols">
              {cities.map((c) => (
                <li key={c.slug}>
                  <Link href={`/jobs/location/${c.slug}`}>
                    <span>{c.name}</span>
                    <span className="num">{byCity.get(c.slug)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
