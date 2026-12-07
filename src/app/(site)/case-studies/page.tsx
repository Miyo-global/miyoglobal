import { JsonLd } from "@/components/JsonLd";
import { ButtonLink, CtaSlab, PageHero } from "@/components/ui";
import { CASE_INDUSTRY, industryBySlug } from "@/content/company";
import { CASES, CASES_NOTE } from "@/content/site";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { SITE_URL } from "@/lib/seo";
import "@/styles/pages/company.css";

const def: PageDef = {
  path: "/case-studies",
  title: "Case Studies: Clinical Review, Radiology, AI Data Work",
  description: "Three delivery dossiers: 11 US physicians live in two weeks, 3,750 CT and MRI reports by 45 radiologists, and 95%+ accuracy held by 100+ data contributors.",
  crumbs: [{ name: "Case studies", href: "/case-studies" }],
  og: { title: "Three dossiers, one number each", eyebrow: "Case studies" },
  type: "CollectionPage",
};

export const metadata = defineMeta(def);

export default function CaseStudiesPage() {
  return (
    <>
      <JsonLd
        data={pageGraph(def, [
          {
            "@type": "ItemList",
            "@id": `${SITE_URL}${def.path}#dossiers`,
            itemListElement: CASES.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: `${SITE_URL}${def.path}#${c.id}` })),
          },
        ])}
      />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow="Case studies"
        title={
          <>
            Three dossiers, <em>one number each</em>
          </>
        }
        lead="Each dossier sets out the challenge, our approach and the outcome, with the numbers exactly as published."
        aside={
          <nav aria-label="Dossiers on this page" className="co-toc">
            <p className="mono co-label">On this page</p>
            <ol>
              {CASES.map((c) => (
                <li key={c.id}>
                  <a href={`#${c.id}`}>
                    <span className="mono">{c.ref.replace("DOSSIER ", "")}</span>
                    <span>{c.sector}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        }
      />

      <div className="co-cases">
        {CASES.map((c) => {
          const ind = industryBySlug(CASE_INDUSTRY[c.id])!;
          return (
            <article key={c.id} id={c.id} className="co-case section" aria-labelledby={`${c.id}-title`}>
              <div className="wrap grid split-4-8">
                <header className="co-case-side">
                  <p className="mono co-case-ref">{c.ref}</p>
                  <p className="mono co-case-label">
                    {c.sector} · {c.discipline}
                  </p>
                  <p className="co-case-hero">
                    <span className="num co-case-hero-value">{c.hero.value}</span>
                    <span className="mono co-case-hero-label">{c.hero.label}</span>
                  </p>
                </header>
                <div className="co-case-body">
                  <h2 id={`${c.id}-title`} className="h2 co-case-title">
                    {c.title}
                  </h2>
                  <p className="lead muted">{c.summary}</p>
                  <dl className="co-cao">
                    <div>
                      <dt className="mono">Challenge</dt>
                      <dd>{c.challenge}</dd>
                    </div>
                    <div>
                      <dt className="mono">Approach</dt>
                      <dd>{c.approach}</dd>
                    </div>
                    <div>
                      <dt className="mono">Outcome</dt>
                      <dd>{c.outcome}</dd>
                    </div>
                  </dl>
                  <dl className="co-metrics" aria-label="Metrics">
                    {c.metrics.map((m) => (
                      <div key={m.label}>
                        <dt className="mono">{m.label}</dt>
                        <dd className="num">{m.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="row co-case-links">
                    <ButtonLink href="/employers/request-talent" variant="secondary" data-event="cta_request_talent">
                      Request similar talent
                    </ButtonLink>
                    <ButtonLink href={`/industries/${ind.slug}`} variant="ghost">
                      {ind.name}
                    </ButtonLink>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="section-tight rule-top" aria-label="Who delivered this work">
        <div className="wrap co-note">
          <p className="h3">{CASES_NOTE}</p>
          <ButtonLink href="/about" variant="ghost">
            Meet the domain consultants
          </ButtonLink>
        </div>
      </section>

      <CtaSlab title="Have a brief like these?" />
    </>
  );
}
