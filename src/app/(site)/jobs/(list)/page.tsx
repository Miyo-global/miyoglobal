import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { ButtonLink, CtaSlab, FraudNotice, PageHero, RoleTable } from "@/components/ui";
import { JOBS_COPY, JOBS_PAGE } from "@/content/jobs";
import { cityName, filterJobs, filtersToQuery, levelName, paginate, parseFilters, sectorName, typeName, type JobFilters } from "@/lib/jobs";
import { defineMeta, pageGraph } from "@/lib/meta";
import { getBoard } from "@/server/job-board";
import { FilterForm } from "../_components/FilterForm";
import { FilterSheet } from "../_components/FilterSheet";
import { JobStrips } from "../_components/JobStrips";
import { BoardNotices } from "../_components/Notices";
import "@/styles/pages/jobs.css";

export const revalidate = 600;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const keys = Object.keys(sp).filter((k) => sp[k] !== undefined && sp[k] !== "");
  const page = Number(sp.page) || 1;
  const onlyPage = keys.every((k) => k === "page");
  const meta = defineMeta({ ...JOBS_PAGE, noindex: !onlyPage || undefined });
  // Paginated pages are self-canonical; any filtered view canonicalises to /jobs and stays out of the index.
  return { ...meta, alternates: { ...meta.alternates, canonical: onlyPage && page > 1 ? `/jobs?page=${page}` : "/jobs" } };
}

const FACETS = [
  ["q", (v: string) => `“${v}”`],
  ["sector", sectorName],
  ["location", cityName],
  ["type", typeName],
  ["level", levelName],
] as const;

function Chips({ f }: { f: JobFilters }) {
  const active = FACETS.filter(([k]) => f[k]);
  if (!active.length) return null;
  return (
    <div className="jobs-chips">
      <p className="sr-only">Applied filters</p>
      <ul role="list" className="jobs-chip-list">
        {active.map(([k, label]) => (
          <li key={k}>
            <Link href={`/jobs${filtersToQuery(f, { [k]: undefined, page: 1 })}`} className="jobs-chip" aria-label={`Remove filter: ${label(String(f[k]))}`}>
              <span>{label(String(f[k]))}</span>
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </Link>
          </li>
        ))}
        {active.length > 1 && (
          <li>
            <Link href="/jobs" className="link small jobs-chip-clear">
              Clear all
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
}

function Pager({ f, page, pages }: { f: JobFilters; page: number; pages: number }) {
  if (pages < 2) return null;
  const href = (p: number) => `/jobs${filtersToQuery(f, { page: p })}`;
  return (
    <nav className="jobs-pager" aria-label="Result pages">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className="jobs-pager-step">
          Previous
        </Link>
      ) : (
        <span className="jobs-pager-step is-off" aria-hidden="true">
          Previous
        </span>
      )}
      <ol role="list" className="jobs-pager-pages">
        {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
          <li key={p}>
            <Link href={href(p)} className="num" aria-current={p === page ? "page" : undefined} aria-label={`Page ${p}`}>
              {p}
            </Link>
          </li>
        ))}
      </ol>
      {page < pages ? (
        <Link href={href(page + 1)} rel="next" className="jobs-pager-step">
          Next
        </Link>
      ) : (
        <span className="jobs-pager-step is-off" aria-hidden="true">
          Next
        </span>
      )}
    </nav>
  );
}

export default async function JobsPage({ searchParams }: Props) {
  const f = parseFilters(await searchParams);
  const board = await getBoard();
  const all = filterJobs(board.jobs, f);
  const { items, page, pages, total } = paginate(all, f.page);
  const activeCount = FACETS.filter(([k]) => k !== "q" && f[k]).length;
  const sortLink = (sort: "newest" | "relevance") => `/jobs${filtersToQuery(f, { sort, page: 1 })}`;

  return (
    <>
      <JsonLd data={pageGraph(JOBS_PAGE)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Jobs", href: "/jobs" }]}
        eyebrow={JOBS_COPY.eyebrow}
        title={
          <>
            Find the role that <em>fits.</em>
          </>
        }
        lead={JOBS_COPY.lead}
        aside={
          <div className="jobs-hero-count">
            <p className="num jobs-hero-num">{board.jobs.length}</p>
            <p className="mono muted">{board.jobs.length === 1 ? "Open role" : "Open roles"} listed</p>
          </div>
        }
      />

      <section className="section jobs-board" aria-labelledby="jobs-results-title">
        <div className="wrap">
          <BoardNotices board={board} listed={items} />
          <div className="jobs-layout">
            <aside className="jobs-rail" aria-label="Filters">
              <FilterForm id="rail" f={f} jobs={board.jobs} />
            </aside>
            <div className="jobs-results">
              <h2 id="jobs-results-title" className="sr-only">
                Results
              </h2>
              <div className="jobs-toolbar">
                <p className="jobs-count" role="status" aria-live="polite" aria-atomic="true">
                  <span className="num">{total}</span> {total === 1 ? "role" : "roles"}
                  {pages > 1 && (
                    <span className="muted small">
                      {" "}
                      · page {page} of {pages}
                    </span>
                  )}
                </p>
                <div className="jobs-toolbar-right">
                  <div className="jobs-mobile-filters">
                    <FilterSheet label="Filters" count={activeCount}>
                      <FilterForm id="sheet" f={f} jobs={board.jobs} />
                    </FilterSheet>
                  </div>
                  <nav className="jobs-sort" aria-label="Sort roles">
                    <span className="mono muted">Sort</span>
                    <Link href={sortLink("newest")} aria-current={f.sort !== "relevance" ? "true" : undefined}>
                      Newest
                    </Link>
                    <Link href={sortLink("relevance")} aria-current={f.sort === "relevance" ? "true" : undefined} title={f.q ? undefined : "Relevance applies when you search by role or skill"}>
                      Relevance
                    </Link>
                  </nav>
                </div>
              </div>
              <Chips f={f} />
              {items.length ? (
                <>
                  <RoleTable jobs={items} caption={`Open roles, page ${page} of ${pages}`} />
                  <Pager f={f} page={page} pages={pages} />
                </>
              ) : (
                <div className="jobs-empty">
                  <h3 className="h3">{JOBS_COPY.emptyTitle}</h3>
                  <p className="muted">{JOBS_COPY.emptyText}</p>
                  <div className="row">
                    <ButtonLink href="/jobs" variant="secondary">
                      Clear filters
                    </ButtonLink>
                    <ButtonLink href="/candidates/register">Register interest</ButtonLink>
                  </div>
                </div>
              )}
              <div className="jobs-fraud">
                <FraudNotice />
              </div>
            </div>
          </div>
        </div>
      </section>

      <JobStrips jobs={board.jobs} />

      <CtaSlab
        title="Not seeing the right role?"
        text="Register your CV once. When a role fits your experience, a recruiter gets in touch to talk it through."
        primary={{ href: "/candidates/register", label: "Register your CV" }}
        secondary={{ href: "/candidates", label: "How we work with candidates" }}
      />
    </>
  );
}
