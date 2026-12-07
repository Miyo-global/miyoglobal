import type { ReactNode } from "react";
import { CtaSlab, PageHero } from "@/components/ui";
import { LEGAL_CTA } from "@/content/legal";
import "@/styles/pages/legal.css";

export type LegalSection = { id: string; heading: string; body: ReactNode };

/** Quiet editorial template shared by the privacy, terms, disclosure and editorial-policy pages. */
export function LegalPage({
  crumb,
  path,
  title,
  lead,
  updated,
  sections,
  ctaTitle = LEGAL_CTA.title,
}: {
  crumb: string;
  path: string;
  title: ReactNode;
  lead: ReactNode;
  /** As printed on the page today, e.g. "July 2026". Omit when the page states no date. */
  updated?: string;
  sections: LegalSection[];
  ctaTitle?: string;
}) {
  return (
    <>
      <PageHero crumbs={[{ name: "Home", href: "/" }, { name: crumb, href: path }]} eyebrow="Legal" title={title} lead={lead} />
      <div className="wrap legal-layout section">
        {updated && (
          <p className="mono legal-updated">
            Last updated: <time>{updated}</time>
          </p>
        )}
        <nav className="legal-toc" aria-labelledby="legal-toc-title">
          <p id="legal-toc-title" className="mono legal-toc-title">
            On this page
          </p>
          <ol role="list" className="legal-toc-list">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.heading}</a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="legal-body">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="legal-section" aria-labelledby={`${s.id}-h`}>
              <h2 id={`${s.id}-h`} className="legal-h">
                {s.heading}
              </h2>
              <div className="legal-text">{s.body}</div>
            </section>
          ))}
        </article>
      </div>
      <CtaSlab title={ctaTitle} text={LEGAL_CTA.text} primary={LEGAL_CTA.primary} secondary={LEGAL_CTA.secondary} />
    </>
  );
}
