import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { ButtonLink, CtaSlab, Eyebrow, FraudNotice, PageHero, SearchBox, SectionHeader } from "@/components/ui";
import { CANDIDATES_PAGE, CANDIDATE_STEPS, RESOURCES } from "@/content/jobs";
import { SECTORS, countBy } from "@/lib/jobs";
import { defineMeta, pageGraph } from "@/lib/meta";
import { getBoard } from "@/server/job-board";
import "@/styles/pages/jobs.css";

export const revalidate = 600;
export const metadata = defineMeta(CANDIDATES_PAGE);

export default async function CandidatesPage() {
  const board = await getBoard();
  const bySector = countBy(board.jobs, (j) => j.sector);
  return (
    <>
      <JsonLd data={pageGraph(CANDIDATES_PAGE)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Candidates", href: "/candidates" }]}
        eyebrow="For candidates"
        title={
          <>
            Your next role, <em>handled with care.</em>
          </>
        }
        lead="Search the roles we are hiring for in India and the UAE, or register your CV once and hear from a recruiter when a role fits."
        aside={
          <div className="jobs-hero-search">
            <SearchBox count={board.jobs.length} idPrefix="cand" />
            <p className="small muted">
              Or{" "}
              <Link className="link" href="/candidates/register">
                upload your CV
              </Link>{" "}
              and let roles come to you.
            </p>
          </div>
        }
      />

      <section className="section" aria-labelledby="how-title">
        <div className="wrap grid split-4-8">
          <SectionHeader id="how-title" eyebrow="How it works" title={<>How MIYO works <em>for you.</em></>} />
          <ol role="list" className="jobs-steps">
            {CANDIDATE_STEPS.map((s, i) => (
              <li key={s.step} className="jobs-step">
                <span className="mono jobs-step-index">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="h4">{s.step}</h3>
                <p className="muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section ground-cool" aria-labelledby="sectors-title">
        <div className="wrap grid split-4-8">
          <SectionHeader id="sectors-title" eyebrow="Featured sectors" title="Where we hire" lead="Browse open roles by the sector you work in." />
          <ul role="list" className="jobs-sector-rows">
            {SECTORS.map((s, i) => (
              <li key={s.slug}>
                <Link href={`/jobs/sector/${s.slug}`} className="jobs-sector-row">
                  <span className="mono muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="jobs-sector-name">{s.name}</span>
                  <span className="num muted">
                    {bySector.get(s.slug) ?? 0} {(bySector.get(s.slug) ?? 0) === 1 ? "role" : "roles"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="safe-title">
        <div className="wrap grid split-5-7 jobs-resources-teaser">
          <div className="stack">
            <Eyebrow>Resources</Eyebrow>
            <h2 id="safe-title" className="h2">
              Prepare well, <em>stay safe.</em>
            </h2>
            <p className="lead">Plain-language tips on your CV, your interviews and spotting recruitment fraud.</p>
            <ButtonLink href="/candidates/resources" variant="ghost">
              Read the candidate tips
            </ButtonLink>
          </div>
          <div className="stack-lg">
            <ul role="list" className="rule-list">
              {RESOURCES.map((r) => (
                <li key={r.id}>
                  <Link href={`/candidates/resources#${r.id}`} className="jobs-resource-link">
                    <span className="h4">{r.title}</span>
                    <span className="small muted">{r.tips[0]}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <FraudNotice />
          </div>
        </div>
      </section>

      <CtaSlab
        title="Upload your CV once"
        text="Register with a short form and an optional CV. When a role fits your experience, a recruiter gets in touch to talk it through."
        primary={{ href: "/candidates/register", label: "Upload your CV" }}
        secondary={{ href: "/jobs", label: "Search jobs" }}
      />
    </>
  );
}
