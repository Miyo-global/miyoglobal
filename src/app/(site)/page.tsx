import Link from "next/link";
import { Fragment } from "react";
import { JsonLd } from "@/components/JsonLd";
import { LatestRoles } from "@/components/LatestRoles";
import { fmtDate } from "@/components/post-card";
import {
  Accordion,
  Arrow,
  ButtonLink,
  CtaSlab,
  DossierCard,
  Eyebrow,
  FraudNotice,
  InsightCard,
  Ladder,
  OfficeCard,
  PersonCard,
  ProofBand,
  RouteArc,
  SampleBadge,
  SearchBox,
  SectionHeader,
  Timeline,
} from "@/components/ui";
import { DOORS, HOME_DEF, HOME_INDUSTRIES, HOW_WE_HIRE, LADDER, PIPELINE, TRUST_LINE } from "@/content/home";
import { CASES, HERO_LEAD, HOME_FAQ, OFFICES, PEOPLE, POSITIONING, PROCESS, PROOF } from "@/content/site";
import { postedLabel, typeName, type Job } from "@/lib/jobs";
import { defineMeta, faqNode, pageGraph } from "@/lib/meta";
import { getBoard, type Board } from "@/server/job-board";
import { latest, type CardPost } from "@/server/services/public";
import "@/styles/pages/home.css";

export const metadata = defineMeta(HOME_DEF);
export const revalidate = 300;

async function latestPosts(): Promise<CardPost[]> {
  try {
    return await latest(3);
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [board, posts] = await Promise.all([getBoard(), latestPosts()]);
  const count = board.jobs.length;
  const anySample = board.jobs.slice(0, 6).some((j) => j.isSample);
  const leaders = PEOPLE.filter((p) => p.group === "leadership");
  const advisors = PEOPLE.filter((p) => p.group === "advisor");
  const [wideCase, ...otherCases] = [CASES[1], CASES[0], CASES[2]];

  return (
    <>
      {/* 1. Hero */}
      <section className="hero-navy on-navy home-hero" aria-labelledby="home-title">
        <div className="wrap home-hero-grid">
          <div className="home-hero-intro">
            <Eyebrow>{POSITIONING}</Eyebrow>
            <h1 id="home-title" className="display home-hero-title">
              {["Build", "teams", "that"].map((w) => (
                <Fragment key={w}>
                  <span className="rise">{w}</span>{" "}
                </Fragment>
              ))}
              <em className="rise rise-2">own outcomes.</em>
            </h1>
            <p className="lead home-hero-lead">{HERO_LEAD}</p>
          </div>

          <div className="home-doors">
            <div className="home-door home-door-hire">
              <h2 className="mono home-door-label">
                {DOORS.hiring.label}
              </h2>
              <p className="home-door-text">{DOORS.hiring.text}</p>
              <div className="row">
                <ButtonLink href="/employers/request-talent" variant="on-navy" data-event="cta_request_talent">
                  Request talent
                </ButtonLink>
                <ButtonLink href="/employers" variant="ghost">
                  See how we hire
                </ButtonLink>
              </div>
            </div>
            <div className="home-door home-door-look">
              <h2 className="mono home-door-label">
                {DOORS.looking.label}
              </h2>
              <p className="home-door-text">{DOORS.looking.text}</p>
              <SearchBox count={count} onNavy idPrefix="hero" />
              <ButtonLink href="/candidates/register" variant="ghost" className="home-door-cv">
                Upload your CV
              </ButtonLink>
            </div>
          </div>

          <MandateBoard board={board} />
        </div>

        <div className="wrap">
          <ul className="mono home-trust" aria-label="Where we work">
            {TRUST_LINE.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 2. Proof */}
      <section className="section home-proof" aria-label="MIYO Global in numbers">
        <div className="wrap">
          <ProofBand items={PROOF} label="MIYO Global in numbers" source="As stated across this site." />
        </div>
      </section>

      {/* 3. How we hire */}
      <section className="section rule-top" aria-labelledby="how-we-hire">
        <div className="wrap">
          <SectionHeader
            id="how-we-hire"
            eyebrow="How we hire"
            index="01"
            title={
              <>
                Three ways to <em>build the team.</em>
              </>
            }
            lead="From a single hard-to-fill role to a complete capability centre: one accountable partner, execution-first."
            split
          />
          <div className="home-hire">
            {HOW_WE_HIRE.map((c) => (
              <div key={c.name} className="home-hire-col">
                <p className="mono home-hire-index">{c.index}</p>
                <h3 className="h3">{c.name}</h3>
                <p className="muted home-hire-scope">{c.scope}</p>
                <ul className="home-hire-links">
                  {c.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} className="home-arrow-link">
                        <span>{l.label}</span>
                        <Arrow />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Engagement ladder */}
      <section className="section rule-top ground-white" aria-labelledby="ladder">
        <div className="wrap">
          <SectionHeader
            id="ladder"
            eyebrow="Engagement"
            index="02"
            title={
              <>
                Start where it <em>makes sense.</em>
              </>
            }
            lead="Start with a pilot role, a managed pod, or a GCC conversation. We come back with a plan and ramp-up timelines, fast."
            link={{ href: "/employers/request-talent", label: "Send a brief" }}
            split
          />
          <Ladder rungs={LADDER} />
        </div>
      </section>

      {/* 5. Process on navy */}
      <section className="section on-navy home-process" aria-labelledby="process">
        <div className="wrap">
          <SectionHeader
            id="process"
            eyebrow="Process"
            index="03"
            title={
              <>
                From request to live in <em>about two weeks.</em>
              </>
            }
            lead="Named delivery ownership at every step, with human-in-the-loop QA once your team is working."
            split
          />
          <Timeline steps={PROCESS} variant="navy" axis={{ start: "Request", end: "Live in about two weeks" }} label="How an engagement runs" />
        </div>
      </section>

      {/* 6. Industries */}
      <section className="section" aria-labelledby="industries">
        <div className="wrap">
          <SectionHeader
            id="industries"
            eyebrow="Industries"
            index="04"
            title={
              <>
                Where we <em>go deep.</em>
              </>
            }
            link={{ href: "/industries", label: "All industries" }}
            split
          />
          <ol className="home-ind" role="list">
            {HOME_INDUSTRIES.map((ind, i) => (
              <li key={ind.href} className="home-ind-row">
                <span className="mono home-ind-index">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="h3 home-ind-name">
                  <Link href={ind.href}>{ind.name}</Link>
                </h3>
                <p className="home-ind-pain">{ind.pain}</p>
                <p className="small home-ind-ex">
                  <span className="mono">Example work</span>
                  {ind.examples}
                </p>
                <span className="home-ind-go" aria-hidden="true">
                  <Arrow />
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. Latest roles */}
      <div className="home-roles">
        <LatestRoles board={board} count={6} index="05" />
        {anySample && (
          <p className="wrap small muted home-roles-note">
            <SampleBadge /> Sample roles shown for illustration.
          </p>
        )}
      </div>

      {/* 8. Dossiers */}
      <section className="section" aria-labelledby="dossiers">
        <div className="wrap">
          <SectionHeader
            id="dossiers"
            eyebrow="Proof"
            index="06"
            title={
              <>
                One number per <em>engagement.</em>
              </>
            }
            lead="Three dossiers, each with the challenge, the approach and the outcome as delivered."
            link={{ href: "/case-studies", label: "All case studies" }}
            split
          />
          <div className="home-dossiers">
            <DossierCard study={wideCase} wide />
            <div className="grid grid-2 home-dossiers-pair">
              {otherCases.map((c) => (
                <DossierCard key={c.id} study={c} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Insights */}
      <section className="section rule-top ground-white" aria-labelledby="insights">
        <div className="wrap">
          <SectionHeader
            id="insights"
            eyebrow="Insights"
            index="07"
            title={
              <>
                Notes from <em>the field.</em>
              </>
            }
            link={{ href: "/insights", label: "All insights" }}
            split
          />
          <div className={`home-insights${posts.length ? "" : " is-empty"}`}>
            {posts.map((p) => (
              <InsightCard
                key={p.id}
                href={`/blog/${p.slug}`}
                title={p.title}
                category={p.categoryName ?? undefined}
                date={fmtDate(p.publishedAt)}
                minutes={p.readingMinutes || undefined}
                excerpt={p.excerpt ?? undefined}
              />
            ))}
            <article className="home-salary">
              <div>
                <p className="mono home-salary-meta">
                  Salary guide <SampleBadge />
                </p>
                <h3 className="h3 home-salary-title">
                  <Link href="/insights/salary-guide">What roles pay, by city and level.</Link>
                </h3>
              </div>
              <div className="home-salary-body">
                <p className="muted">An illustrative salary guide and calculator. Figures are samples until real data is published.</p>
                <ButtonLink href="/insights/salary-guide" variant="ghost">
                  Open the salary guide
                </ButtonLink>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 10. Presence */}
      <section className="section rule-top" aria-labelledby="presence">
        <div className="wrap grid split-5-7 home-presence">
          <div>
            <SectionHeader
              id="presence"
              eyebrow="Presence"
              index="08"
              title={
                <>
                  Two offices, <em>one team.</em>
                </>
              }
              lead="Operations HQ in Hyderabad with delivery across Bangalore, Pune, Noida and Chennai; a UAE office in Ras Al Khaimah."
            />
            <div className="home-arc">
              <RouteArc />
            </div>
          </div>
          <div className="home-offices">
            {OFFICES.map((o) => (
              <OfficeCard key={o.slug} office={o} />
            ))}
            <ButtonLink href="/locations" variant="ghost">
              Locations
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* 11. Leadership */}
      <section className="section rule-top" aria-labelledby="leadership">
        <div className="wrap">
          <SectionHeader
            id="leadership"
            eyebrow="Leadership"
            index="09"
            title={
              <>
                Founded by <em>veteran operators.</em>
              </>
            }
            link={{ href: "/about", label: "About MIYO Global" }}
            split
          />
          <p className="mono home-people-label">Leadership</p>
          <div className="home-people">
            {leaders.map((p) => (
              <PersonCard key={p.name} person={p} />
            ))}
          </div>
          <p className="mono home-people-label">Domain advisors</p>
          <div className="home-people">
            {advisors.map((p) => (
              <PersonCard key={p.name} person={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 12. Candidates */}
      <section className="section rule-top ground-white" aria-labelledby="candidates">
        <div className="wrap grid split-7-5 home-cand">
          <div>
            <Eyebrow index="10">For candidates</Eyebrow>
            <h2 id="candidates" className="h2">
              Looking for your <em>next role?</em>
            </h2>
            <p className="lead home-cand-lead">{count ? `Search ${count} open roles, or upload` : "Upload"} your CV and we will be in touch when a matching role opens.</p>
            <div className="row home-cand-actions">
              <ButtonLink href="/jobs" data-event="cta_search_jobs">
                Search jobs
              </ButtonLink>
              <ButtonLink href="/candidates/register" variant="secondary">
                Upload CV
              </ButtonLink>
            </div>
          </div>
          <div className="home-cand-notice">
            <FraudNotice />
          </div>
        </div>
      </section>

      {/* 13. FAQ */}
      <section className="section rule-top" aria-labelledby="faq">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="11">FAQ</Eyebrow>
            <h2 id="faq" className="h2">
              Questions, <em>answered.</em>
            </h2>
          </div>
          <Accordion items={HOME_FAQ} />
        </div>
      </section>

      {/* 14. Closing CTA */}
      <CtaSlab />
      <JsonLd data={pageGraph(HOME_DEF, [faqNode("/", HOME_FAQ)])} />
    </>
  );
}

/** Product-UI mandate board for the hero: live count, the three newest roles and the delivery pipeline. */
function MandateBoard({ board }: { board: Board }) {
  const top = board.jobs.slice(0, 3);
  const n = board.jobs.length;
  return (
    <aside className="home-board" aria-labelledby="board-title">
      <header className="home-board-head">
        <h2 id="board-title" className="mono home-board-title">
          Mandate board
        </h2>
        <p className="home-board-count">
          <span className="num home-board-n">{n}</span>
          <span className="mono">open roles</span>
        </p>
      </header>
      {top.length ? (
        <ol className="home-board-list" role="list">
          {top.map((j) => (
            <BoardRow key={j.id} job={j} />
          ))}
        </ol>
      ) : (
        <p className="home-board-empty small">No roles are listed right now. Upload your CV and we will be in touch when a matching role opens.</p>
      )}
      <div className="home-board-pipe" aria-label="Delivery pipeline">
        <p className="mono home-board-pipe-label">Pipeline</p>
        <ol className="home-board-steps mono" role="list">
          {PIPELINE.map((s, i) => (
            <li key={s}>
              <span className="home-board-step-n">{String(i + 1).padStart(2, "0")}</span>
              {s}
            </li>
          ))}
        </ol>
      </div>
      <footer className="home-board-foot">
        <Link href="/jobs" className="home-arrow-link">
          <span>View all {n} roles</span>
          <Arrow />
        </Link>
        {board.samples > 0 && <span className="mono small home-board-note">Includes sample roles</span>}
      </footer>
    </aside>
  );
}

function BoardRow({ job }: { job: Job }) {
  return (
    <li className="home-board-row">
      <p className="mono home-board-meta">
        <span>{job.ref}</span>
        {job.isSample && <SampleBadge />}
        {job.postedAt && <span className="home-board-date">{postedLabel(job.postedAt)}</span>}
      </p>
      <h3 className="home-board-role">
        <Link href={`/jobs/${job.slug}`}>{job.title}</Link>
      </h3>
      <p className="small home-board-where">
        {job.location} · {typeName(job.type)}
      </p>
    </li>
  );
}
