import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb } from "@/components/marketing/Breadcrumb";
import { CtaBand } from "@/components/marketing/CtaBand";
import { CONTAINER, EYEBROW } from "@/components/marketing/styles";
import { caseStudiesPageSection, casesSection } from "@/cms/sections";
import { cmsMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";
import { SITE_URL } from "@/lib/seo";

const def: PageDef = {
  path: "/case-studies",
  title: "Case Studies: Clinical Review, Radiology, AI Data Work",
  description: "Three delivery dossiers: 11 US physicians live in two weeks, 3,750 CT and MRI reports by 45 radiologists, and 95%+ accuracy held by 100+ data contributors.",
  crumbs: [{ name: "Case studies", href: "/case-studies" }],
  og: { title: "Delivered, not promised", eyebrow: "Case studies" },
  type: "CollectionPage",
};

export async function generateMetadata() {
  return cmsMeta(def, (await getContent(caseStudiesPageSection)).seo);
}

export default async function CaseStudiesPage() {
  const [page, { cases, note }] = await Promise.all([getContent(caseStudiesPageSection), getContent(casesSection)]);
  return (
    <>
      <JsonLd
        data={pageGraph({ ...def, title: page.seo.title, description: page.seo.description }, [
          {
            "@type": "ItemList",
            "@id": `${SITE_URL}${def.path}#dossiers`,
            itemListElement: cases.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: `${SITE_URL}${def.path}#${c.id}` })),
          },
        ])}
      />

      {/* Page header */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="cases-title">
        <div className={CONTAINER}>
          <div className="max-w-3xl flex flex-col gap-4">
            <Breadcrumb current="Case studies" />
            <span className={EYEBROW}>{page.hero.eyebrow}</span>
            <h1 id="cases-title" className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              {page.hero.title}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty">{page.hero.lead}</p>
          </div>
        </div>
      </section>

      {/* Case studies */}
      <section className="bg-surface-container-low py-section border-b border-outline-variant" aria-label="Case studies">
        <div className={`${CONTAINER} flex flex-col gap-8`}>
          {cases.map((c) => (
            <article
              key={c.id}
              id={c.id}
              className="p-8 lg:p-10 rounded-lg bg-surface border border-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              aria-labelledby={`${c.id}-title`}
            >
              <div className="lg:col-span-7 flex flex-col gap-4">
                <span className={EYEBROW}>{c.sector}</span>
                <h2 id={`${c.id}-title`} className="font-headline text-headline-sm text-on-surface text-balance">
                  {c.title}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">{c.body}</p>
              </div>
              <dl className="lg:col-span-5 grid grid-cols-3 gap-4 p-6 rounded-lg bg-surface-container-low border border-outline-variant">
                {c.metrics.map((m) => (
                  <div key={m.label} className="flex flex-col">
                    <dt className="font-body text-body-sm text-on-surface-variant">{m.label}</dt>
                    <dd className="order-first font-headline text-headline-sm text-on-surface tabular-nums">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}

          <p className="font-body text-body-md text-on-surface-variant">
            {note.replace(/\s*on the About page\.?$/, "")}
            {/on the About page\.?$/.test(note) && (
              <>
                {" "}on the{" "}
                <Link href="/about" className="text-on-surface underline font-medium">
                  About page
                </Link>
                .
              </>
            )}
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
