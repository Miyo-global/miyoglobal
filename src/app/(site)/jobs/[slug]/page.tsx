import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { ButtonLink, CtaSlab, Eyebrow, FraudNotice, PageHero, SampleBadge, Timeline } from "@/components/ui";
import { HIRING_STEPS, UNAVAILABLE_COPY } from "@/content/jobs";
import { cityName, sectorName, similarJobs, sortNewest, typeName, type Job } from "@/lib/jobs";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { SITE_URL } from "@/lib/seo";
import { getBoard } from "@/server/job-board";
import { CopyLink } from "../_components/CopyLink";
import { fit, fitDescription } from "../_components/fit";
import { jobPostingNode } from "../_components/jobPosting";
import { isRealRefSlug } from "../_components/slugs";
import { ApplyForm, JobBody, SimilarRoles, SpecStrip } from "../_components/JobParts";
import "@/styles/pages/jobs.css";

export const revalidate = 600;

type Props = { params: Promise<{ slug: string }> };

function defFor(job: Job): PageDef {
  const path = `/jobs/${job.slug}`;
  const where = job.cities.length === 1 ? cityName(job.cities[0]) : job.location.split(" / ")[0];
  return {
    path,
    title: fit([`${job.title} Job in ${where} | MIYO Global`, `${job.title} (${job.ref}) | MIYO Global`, `${job.title} | MIYO Global`, `${job.title}: Open Role (${job.ref}) | MIYO Global`, `${job.title}: Open Role in India & the UAE | MIYO Global`], 50, 60),
    description: fitDescription(`${job.title} (${job.ref}), ${job.location}. ${job.summary}`, ["Apply with your CV through MIYO Global.", "Apply with your CV in a few minutes.", "Apply with your CV.", "Apply online.", "Similar roles are listed too.", "Recruited by MIYO Global."]),
    crumbs: [
      { name: "Jobs", href: "/jobs" },
      { name: job.title, href: path },
    ],
    og: { title: job.title, eyebrow: `${job.ref} · ${sectorName(job.sector)}` },
    // Sample roles must never reach search results.
    noindex: job.isSample || undefined,
    type: "ItemPage",
  };
}

const UNAVAILABLE_DEF: PageDef = {
  path: "/jobs",
  title: "Role Temporarily Unavailable: Search Open Roles | MIYO",
  description: "This role cannot be shown right now because our live list of roles could not be loaded. Please try again shortly or browse the other open roles at MIYO Global.",
  noindex: true,
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const job = (await getBoard()).jobs.find((j) => j.slug === slug);
  if (!job) return defineMeta(UNAVAILABLE_DEF);
  return defineMeta(defFor(job));
}

export default async function JobPage({ params }: Props) {
  const { slug } = await params;
  const board = await getBoard();
  const job = board.jobs.find((j) => j.slug === slug);

  if (!job) {
    // src/proxy.ts answers unknown slugs (404) and closed real roles (410) before this page runs. It lets a request
    // through only when the live sheet could not be read, so a real-looking slug gets a calm "try again" page here.
    if (board.live || !isRealRefSlug(slug)) notFound();
    return (
      <>
        <PageHero crumbs={[{ name: "Home", href: "/" }, { name: "Jobs", href: "/jobs" }]} eyebrow="Role" title={UNAVAILABLE_COPY.title} lead={UNAVAILABLE_COPY.lead} actions={<ButtonLink href="/jobs">Browse roles</ButtonLink>} />
        <SimilarRoles jobs={board.jobs.slice(0, 3)} title="Roles you can see now" />
        <CtaSlab title="Register once, hear about new roles" text="Register your CV and a recruiter gets in touch when a role fits your experience." primary={{ href: "/candidates/register", label: "Register your CV" }} secondary={{ href: "/jobs", label: "Search jobs" }} />
      </>
    );
  }

  const def = defFor(job);
  const posting = jobPostingNode(job, cityName);
  const similar = similarJobs(board.jobs, job, 3);
  const others = similar.length ? similar : sortNewest(board.jobs.filter((j) => j.slug !== job.slug)).slice(0, 3);
  // Sample roles carry only their summary as body; show it once, as the lead.
  const hasBody = job.body.length > 0 && !(job.body.length === 1 && job.body[0].kind === "p" && job.body[0].text === job.summary);

  return (
    <>
      <JsonLd data={pageGraph(def, posting ? [posting] : [])} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow={`${job.ref} · ${sectorName(job.sector)}`}
        title={job.title}
        lead={hasBody ? undefined : job.summary}
        actions={
          <>
            {job.isSample && <SampleBadge />}
            <ButtonLink href="#apply">Apply for this role</ButtonLink>
            <CopyLink url={`${SITE_URL}/jobs/${job.slug}`} />
          </>
        }
      />

      <section className="section-tight jobs-spec-section" aria-label="Role details">
        <div className="wrap">
          <SpecStrip job={job} />
        </div>
      </section>

      <section className="section jobs-detail">
        <div className="wrap jobs-detail-grid">
          <article className="jobs-detail-main">
            {hasBody && (
              <section aria-labelledby="about-role" className="jobs-block">
                <h2 id="about-role" className="h3">
                  About the role
                </h2>
                <JobBody blocks={job.body} />
              </section>
            )}
            {job.responsibilities.length > 0 && (
              <section aria-labelledby="responsibilities" className="jobs-block">
                <h2 id="responsibilities" className="h3">
                  Responsibilities
                </h2>
                <ul className="dash-list jobs-list">
                  {job.responsibilities.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </section>
            )}
            {job.requirements.length > 0 && (
              <section aria-labelledby="requirements" className="jobs-block">
                <h2 id="requirements" className="h3">
                  Requirements
                </h2>
                <ul className="dash-list jobs-list">
                  {job.requirements.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </section>
            )}
            <section aria-labelledby="hiring-steps" className="jobs-block">
              <h2 id="hiring-steps" className="h3">
                Hiring steps
              </h2>
              <Timeline steps={HIRING_STEPS} label="Hiring steps for this role" />
            </section>
            <section id="apply" aria-labelledby="apply-title" className="jobs-block jobs-apply">
              <Eyebrow>Apply</Eyebrow>
              <h2 id="apply-title" className="h3">
                Apply for {job.title}
              </h2>
              <ApplyForm job={job} />
            </section>
            <FraudNotice />
          </article>

          <aside className="jobs-panel" aria-label="Apply">
            <div className="jobs-panel-inner">
              <p className="mono muted">{job.ref}</p>
              <p className="jobs-panel-title">{job.title}</p>
              <p className="small muted">
                {job.location} · {typeName(job.type)}
              </p>
              <ButtonLink href="#apply" className="jobs-panel-cta">
                Apply for this role
              </ButtonLink>
              <p className="small muted">CV as PDF or DOCX, up to 3 MB.</p>
            </div>
          </aside>
        </div>
      </section>

      <div className="apply-bar jobs-apply-bar">
        <div className="jobs-apply-bar-text">
          <span className="mono muted">{job.ref}</span>
          <span className="jobs-apply-bar-title">{job.title}</span>
        </div>
        <a href="#apply" className="btn btn-primary">
          <span>Apply</span>
        </a>
      </div>

      <SimilarRoles jobs={others} title={similar.length ? "Similar roles" : "Other open roles"} />

      <CtaSlab
        title="Not quite the right role?"
        text="Register your CV once. When a role fits your experience, a recruiter gets in touch to talk it through."
        primary={{ href: "/candidates/register", label: "Register your CV" }}
        secondary={{ href: "/jobs", label: "Search all roles" }}
      />
    </>
  );
}
