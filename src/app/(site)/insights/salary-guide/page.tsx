import { JsonLd } from "@/components/JsonLd";
import { ButtonLink, Callout, CtaSlab, PageHero, SampleBadge } from "@/components/ui";
import { SALARY_COPY as C, SALARY_META } from "@/content/insights";
import { SALARY_SAMPLE_NOTICE } from "@/content/salary-sample";
import { defineMeta, pageGraph } from "@/lib/meta";
import { SalaryExplorer } from "./SalaryExplorer";
import "@/styles/pages/insights.css";

// noindex in every environment until a real salary dataset exists (CONTENT_NEEDED.md). WebPage and BreadcrumbList only:
// no Dataset, Occupation or salary markup for sample figures.
export const metadata = defineMeta(SALARY_META);

export default function SalaryGuidePage() {
  return (
    <>
      <JsonLd data={pageGraph(SALARY_META)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...SALARY_META.crumbs!]}
        eyebrow={C.eyebrow}
        title={
          <>
            {C.title.before}
            <em>{C.title.em}</em>
          </>
        }
        lead={C.lead}
        aside={
          <div className="ins-notice" role="note">
            <SampleBadge label="Sample data" />
            <p className="ins-notice-line">{SALARY_SAMPLE_NOTICE}</p>
          </div>
        }
      />
      <section className="section" aria-labelledby="ins-sal-title">
        <div className="wrap grid split-4-8">
          <div className="ins-sal-side">
            <h2 id="ins-sal-title" className="h3">
              Salary guide <SampleBadge />
            </h2>
            <h3 className="mono ins-label ins-how-title">{C.howTitle}</h3>
            <dl className="ins-how">
              {C.how.map((h) => (
                <div key={h.term}>
                  <dt>{h.term}</dt>
                  <dd className="muted">{h.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <SalaryExplorer />
        </div>
      </section>
      <section className="section ins-method" aria-labelledby="ins-method-title">
        <div className="wrap grid split-4-8">
          <h2 id="ins-method-title" className="h3">
            {C.methodTitle}
          </h2>
          <div className="stack">
            <Callout title="Sample data">
              <p>{SALARY_SAMPLE_NOTICE}</p>
            </Callout>
            <p className="ins-method-text">{C.method}</p>
            <ButtonLink href="/insights" variant="ghost">
              Back to insights
            </ButtonLink>
          </div>
        </div>
      </section>
      <CtaSlab title={C.cta.title} text={C.cta.text} />
    </>
  );
}
