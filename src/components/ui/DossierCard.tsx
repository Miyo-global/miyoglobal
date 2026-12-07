import Link from "next/link";
import type { CaseStudy } from "@/content/site";
import { Arrow } from "./Button";

/** Case study as a dossier: Challenge / Approach / Outcome with one hero metric and a mono metric row. */
export function DossierCard({ study, headingLevel = 3, link = "/case-studies", wide }: { study: CaseStudy; headingLevel?: 2 | 3; link?: string | null; wide?: boolean }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className={`dossier${wide ? " dossier-wide" : ""}`}>
      <header className="dossier-head">
        <p className="mono dossier-ref">
          {study.ref} · {study.sector}
        </p>
        <H className="h3 dossier-title">{study.title}</H>
      </header>
      <div className="dossier-hero">
        <span className="num dossier-hero-value">{study.hero.value}</span>
        <span className="mono dossier-hero-label">{study.hero.label}</span>
      </div>
      <dl className="dossier-cao">
        <div>
          <dt className="mono">Challenge</dt>
          <dd>{study.challenge}</dd>
        </div>
        <div>
          <dt className="mono">Approach</dt>
          <dd>{study.approach}</dd>
        </div>
        <div>
          <dt className="mono">Outcome</dt>
          <dd>{study.outcome}</dd>
        </div>
      </dl>
      <dl className="dossier-metrics">
        {study.metrics.map((m) => (
          <div key={m.label}>
            <dt className="mono">{m.label}</dt>
            <dd className="num">{m.value}</dd>
          </div>
        ))}
      </dl>
      {link && (
        <Link className="btn btn-ghost" href={link}>
          <span>Read the dossier</span>
          <Arrow />
        </Link>
      )}
    </article>
  );
}
