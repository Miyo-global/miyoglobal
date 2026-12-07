import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Arrow, ButtonLink, CtaSlab, Eyebrow, PageHero } from "@/components/ui";
import { INDUSTRIES } from "@/content/company";
import { MODELS } from "@/content/site";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { SITE_URL } from "@/lib/seo";
import "@/styles/pages/company.css";

const def: PageDef = {
  path: "/industries",
  title: "Industries We Staff: Tech, GCC, Healthcare, AI Data",
  description: "Staffing and managed delivery for technology, GCC and captive centres, healthcare and life sciences, and AI data and localization, across India and the UAE.",
  crumbs: [{ name: "Industries", href: "/industries" }],
  og: { title: "Four sectors, one accountable partner", eyebrow: "Industries" },
  type: "CollectionPage",
};

export const metadata = defineMeta(def);

export default function IndustriesPage() {
  return (
    <>
      <JsonLd
        data={pageGraph(def, [
          {
            "@type": "ItemList",
            "@id": `${SITE_URL}${def.path}#industries`,
            itemListElement: INDUSTRIES.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.name, url: `${SITE_URL}/industries/${i.slug}` })),
          },
        ])}
      />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow="Industries"
        title={
          <>
            Four sectors, <em>one accountable partner</em>
          </>
        }
        lead="Each sector page sets out what changes, the roles we hire, the engagement models that fit, and the roles open now."
      />

      <section className="section-tight" aria-label="Industries">
        <div className="wrap">
          <ol className="co-ind-list">
            {INDUSTRIES.map((i) => (
              <li key={i.slug} className="co-ind">
                <span className="mono co-ind-n">{i.index}</span>
                <h2 className="h2 co-ind-name">
                  <Link href={`/industries/${i.slug}`}>{i.name}</Link>
                </h2>
                <p className="co-ind-pain">{i.pain}</p>
                <div className="co-ind-roles">
                  <p className="mono co-label">Example roles</p>
                  <p className="small">{i.roles.slice(0, 4).join(" · ")}</p>
                </div>
                <span className="co-ind-go" aria-hidden="true">
                  <Arrow />
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-models-pointer">
        <div className="wrap grid split-5-7">
          <div>
            <Eyebrow>Engagement models</Eyebrow>
            <h2 id="co-models-pointer" className="h2">
              Every sector runs on the same four models
            </h2>
          </div>
          <div className="stack-lg">
            <ul className="co-model-names">
              {MODELS.map((m) => (
                <li key={m.name}>
                  <span className="h4">{m.name}</span>
                  <span className="small muted">{m.line}</span>
                </li>
              ))}
            </ul>
            <ButtonLink href="/employers" variant="ghost">
              How each model works
            </ButtonLink>
          </div>
        </div>
      </section>

      <CtaSlab title="Hiring in one of these sectors?" />
    </>
  );
}
