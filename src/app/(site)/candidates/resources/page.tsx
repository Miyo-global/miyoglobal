import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { CtaSlab, Eyebrow, FraudNotice, PageHero } from "@/components/ui";
import { RESOURCES, RESOURCES_PAGE } from "@/content/jobs";
import { defineMeta, pageGraph } from "@/lib/meta";
import "@/styles/pages/jobs.css";

export const metadata = defineMeta(RESOURCES_PAGE);

export default function ResourcesPage() {
  return (
    <>
      <JsonLd data={pageGraph(RESOURCES_PAGE)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...RESOURCES_PAGE.crumbs!]}
        eyebrow="Candidates · Resources"
        title={
          <>
            Tips for a <em>better search.</em>
          </>
        }
        lead="Short, practical notes on your CV, your interviews and staying safe from recruitment fraud. For longer guides, read our blog."
      />
      <nav className="section-tight rule-bottom" aria-label="On this page">
        <div className="wrap row jobs-toc">
          <span className="mono muted">On this page</span>
          {RESOURCES.map((r) => (
            <a key={r.id} href={`#${r.id}`} className="link">
              {r.title}
            </a>
          ))}
        </div>
      </nav>
      {RESOURCES.map((r, i) => (
        <section key={r.id} id={r.id} className={`section${i % 2 ? " ground-cool" : ""}`} aria-labelledby={`${r.id}-title`}>
          <div className="wrap grid split-4-8">
            <div>
              <Eyebrow index={String(i + 1).padStart(2, "0")}>Tips</Eyebrow>
              <h2 id={`${r.id}-title`} className="h2">
                {r.title}
              </h2>
            </div>
            <div className="stack-lg">
              <ol role="list" className="rule-list jobs-tips">
                {r.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
              {r.id === "safe-hiring" && <FraudNotice />}
            </div>
          </div>
        </section>
      ))}
      <section className="section-tight rule-top">
        <div className="wrap row">
          <p className="lead">Longer guides on hiring, careers and the markets we work in are on the</p>
          <Link href="/blog" className="link link-gold">
            MIYO Journal
          </Link>
        </div>
      </section>
      <CtaSlab title="Ready when you are" text="Search the roles we are hiring for now, or register your CV and hear from a recruiter when a role fits." primary={{ href: "/jobs", label: "Search jobs" }} secondary={{ href: "/candidates/register", label: "Register your CV" }} />
    </>
  );
}
